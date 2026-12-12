/** biome-ignore-all lint/style/useConst: <explanation> */
import bcrypt from "bcryptjs";
import crypto from "crypto";
import ejs from "ejs";
import type { TokenPayload } from "google-auth-library";
import httpStatus from "http-status";
import type { JwtPayload, SignOptions } from "jsonwebtoken";
import path from "path";
import {
  AuthProvider,
  UserRole,
  Status,
} from "../../../../prisma/schema/generated/prisma/enums";
import config from "../../config";
import { googleClient } from "../../lib/googleAuth";
import { prisma } from "../../lib/prisma";
import { redisClient } from "../../lib/redis";
import { AppError } from "../../utils/AppError";
import { jwtUtils } from "../../utils/jwt";
import type {
  IForgotPasswordPayload,
  IGoogleLoginPayload,
  ILoginUserPayload,
  IRegistercitizenPayload,
  IRequestUser,
  IResetPasswordPayload,
  IVerifyEmailPayload,
} from "./auth.interface";
import { sendEmail } from "../../lib/brevo";

const registerCitizen = async (payload: IRegistercitizenPayload) => {
  const { name, password,phone } = payload;

  const email = payload.email.trim().toLowerCase();
  const isUserExists = await prisma.user.findUnique({
    where: { email },
  });


  if (isUserExists) {
    throw new AppError(
      httpStatus.CONFLICT,
      "User with this email already exists",
    );
  }

  const hashedPassword = await bcrypt.hash(password, 8);
  const expirationSeconds = 5 * 60;
  const otpKey = `citizen-registration-otp:${email}`;
  const otpValue = crypto.randomInt(100000, 1000000).toString();

  if (config.node_env === "development") {
    console.log(`[dev] OTP ${email} : ${otpValue}`);
  }
  await redisClient.set(otpKey, otpValue, {
    expiration: {
      type: "EX",
      value: expirationSeconds,
    },
  });

  const citizenRegistrationKey = `citizen-registration-data:${email}`;
  const redisUserDataPayload = {
    name,
    email,
    password: hashedPassword,
    phone,
  };

  await redisClient.set(
    citizenRegistrationKey,
    JSON.stringify(redisUserDataPayload),
    {
      expiration: {
        type: "EX",
        value: expirationSeconds,
      },
    },
  );

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/registration-user-otp.ejs",
  );

  const templateData = {
    name,
    email,
    otp: otpValue,
    expirationMinutes: expirationSeconds / 60,
  };

  const html = await ejs.renderFile(tempatePath, templateData);

  await sendEmail({
    to: email,
    subject: "Email Verification",
    html,
  });
};

const verifyCitizenEmail = async (payload: IVerifyEmailPayload) => {
  const otp = payload.otp;
  const email = payload.email.trim().toLowerCase();
  const isUserExist = await prisma.user.findUnique({
    where: { email },
  });
  if (isUserExist?.Status === "BLOCKED") {
    throw new AppError(httpStatus.FORBIDDEN, "User is Blocked");
  }

  if (isUserExist?.isemailVerified) {
    throw new AppError(httpStatus.CONFLICT, "Email ALready Verified");
  }

  if ( isUserExist?.Status === "DELETED") {
    throw new AppError(httpStatus.FORBIDDEN, "User is Deleted");
  }

  const otpKey = `citizen-registration-otp:${email}`;

  const redisOtp = await redisClient.get(otpKey);

  if (!redisOtp) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid OTP");
  }
  if (redisOtp !== otp) {
    throw new AppError(httpStatus.BAD_REQUEST, "OTP Does Not Match");
  }

  await redisClient.del(otpKey);

  const citizenRegistrationKey = `citizen-registration-data:${email}`;

  const rediscitizenData = await redisClient.get(citizenRegistrationKey);

  if (!rediscitizenData) {
    throw new AppError(httpStatus.NOT_FOUND, "Patient Doesnt Exist");
  }

  const citizenPayload: IRegistercitizenPayload = JSON.parse(rediscitizenData);

  const createdUser = await prisma.user.create({
    data: {
      name: citizenPayload.name,
      email: citizenPayload.email,
      password: citizenPayload.password,
      role: UserRole.CITIZEN,
      Status: Status.ACTIVE,
      isemailVerified: true,
    },
    omit: { password: true },
  });

  await redisClient.del(citizenRegistrationKey);

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/citizen-welcome-email.ejs",
  );

  const templateData = {
    name: createdUser.name,
  };

  const html = await ejs.renderFile(tempatePath, templateData);

  await sendEmail({
    to: email,
    subject: "Welcome To City Complaint & Service Request Platform.",
    html,
  });

  const { ...user } = createdUser;
  const jwtPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in as SignOptions,
  );

  const refreshToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_refresh_secret,
    config.jwt_refresh_expires_in as SignOptions,
  );

  return {
    user,
    accessToken,
    refreshToken,
  };
};

const loginUser = async (payload: ILoginUserPayload) => {

  const { password } = payload;
  const email = payload.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
  });
  if (!user) {
    // throw new Error("User not found");
    throw new AppError(httpStatus.NOT_FOUND, "User Not Found");
  }

  if (user.Status === Status.BLOCKED) {
    throw new AppError(httpStatus.FORBIDDEN, "User is blocked");
  }

  if ( user.Status === Status.DELETED) {
    throw new AppError(httpStatus.FORBIDDEN, "User is deleted");
  }

  if (user.password === null && user.googleId !== null) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "User Already Has Account Registered With Google. Try To Login With Google.",
    );
  }
// console.log(user)
  const isPasswordMatched = await bcrypt.compare(
    password,
    user.password as string,
  );

  if (!isPasswordMatched) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Invalid credentials");
  }

  const jwtPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in as SignOptions,
  );

  const refreshToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_refresh_secret,
    config.jwt_refresh_expires_in as SignOptions,
  );

  return {
    accessToken,
    refreshToken,
  };
};

const getMe = async (user: IRequestUser) => {
  const isUserExists = await prisma.user.findUnique({
    where: {
      id: user.userId,
    },
    omit: {
      password: true,
    },
  });

  if (!isUserExists) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  return isUserExists;
};

const refreshToken = async (token: string) => {
  const verifiedRefreshToken = jwtUtils.verifyToken(
    token,
    config.jwt_refresh_secret,
  );

  if (!verifiedRefreshToken.success || !verifiedRefreshToken.data) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      config.node_env === "development"
        ? verifiedRefreshToken.error
        : "Invalid refresh token",
    );
  }

  const data = verifiedRefreshToken.data as JwtPayload;

  const user = await prisma.user.findUnique({
    where: { id: data.userId },
  });

  if (!user || user.Status !== Status.ACTIVE) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "User is inactive or not found",
    );
  }

  const jwtPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in as SignOptions,
  );

  const refreshToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_refresh_secret,
    config.jwt_refresh_expires_in as SignOptions,
  );

  return {
    accessToken,
    refreshToken,
  };
};


const googleLogin = async (payload: IGoogleLoginPayload) => {
  // ==========================================
  // 1. VERIFY GOOGLE ID TOKEN
  // ==========================================

  let googleIdTokenPayload: TokenPayload | undefined;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: payload.idToken,
      audience: config.google_client_id,
    });

    googleIdTokenPayload = ticket.getPayload();
  } catch (error) {
    console.error("Google ID Token Verification Failed:", error);

    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "Invalid Or Expired Google ID Token",
    );
  }

  if (!googleIdTokenPayload) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "Invalid Or Expired Google ID Token",
    );
  }

  // ==========================================
  // 2. VALIDATE GOOGLE USER INFORMATION
  // ==========================================

  const email = googleIdTokenPayload.email?.trim().toLowerCase();
  const googleId = googleIdTokenPayload.sub;
  const name = googleIdTokenPayload.name;

  if (!email) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Google Email Not Found",
    );
  }

  if (!googleId) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Google ID Not Found",
    );
  }

  if (!googleIdTokenPayload.email_verified) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "Google Email Is Not Verified",
    );
  }

  if (!name) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Google User Name Not Found",
    );
  }

  // ==========================================
  // 3. FIND USER BY GOOGLE ID
  // ==========================================

  let user = await prisma.user.findFirst({
    where: {
      googleId,
      role: UserRole.CITIZEN,
    },
  });

  // ==========================================
  // 4. FIND USER BY EMAIL IF GOOGLE ID NOT FOUND
  // ==========================================

  if (!user) {
    const existingUser = await prisma.user.findFirst({
      where: {
        email,
        role: UserRole.CITIZEN,
      },
    });

    if (existingUser) {
      // Check blocked account
      if (existingUser.Status === Status.BLOCKED) {
        throw new AppError(
          httpStatus.FORBIDDEN,
          "User Is Blocked",
        );
      }

      // Check deleted account
      if (existingUser.Status === Status.DELETED) {
        throw new AppError(
          httpStatus.FORBIDDEN,
          "User Is Deleted",
        );
      }

      // Check whether Google ID is linked to another account
      if (
        existingUser.googleId &&
        existingUser.googleId !== googleId
      ) {
        throw new AppError(
          httpStatus.CONFLICT,
          "This Email Is Already Linked To Another Google Account",
        );
      }

      // Verify existing email/password account
      if (
        existingUser.authProvider === AuthProvider.EMAIL &&
        !existingUser.isemailVerified
      ) {
        throw new AppError(
          httpStatus.FORBIDDEN,
          "Email Not Verified",
        );
      }

      // Link Google account with existing account
      user = await prisma.user.update({
        where: {
          id: existingUser.id,
        },
        data: {
          googleId,
        },
      });
    } else {
      // ==========================================
      // 5. REGISTER NEW GOOGLE USER
      // ==========================================

      user = await prisma.user.create({
        data: {
          name,
          email,
          role: UserRole.CITIZEN,
          googleId,
          authProvider: AuthProvider.GOOGLE,
          isemailVerified: true,
          Status: Status.ACTIVE,
        },
      });

      // ==========================================
      // 6. SEND WELCOME EMAIL
      // ==========================================

      try {
        const templatePath = path.join(
          process.cwd(),
          "src/app/templates/citizen-welcome-email.ejs",
        );

        const html = await ejs.renderFile(templatePath, {
          name: user.name,
        });

        await sendEmail({
          to: user.email,
          subject:
            "Welcome To City Complaint & Service Request Platform.",
          html,
        });
      } catch (emailError) {
        // Email failure should not invalidate registration
        console.error("Welcome Email Failed:", emailError);
      }
    }
  }

  // ==========================================
  // 7. FINAL USER VALIDATION
  // ==========================================

  if (!user) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "User Not Found",
    );
  }

  if (user.role !== UserRole.CITIZEN) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You Are Not Allowed To Login As A Citizen",
    );
  }

  if (user.Status === Status.BLOCKED) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "User Is Blocked",
    );
  }

  if (user.Status === Status.DELETED) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "User Is Deleted",
    );
  }

  // ==========================================
  // 8. GENERATE JWT TOKENS
  // ==========================================

  const jwtPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in as SignOptions,
  );

  const refreshToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_refresh_secret,
    config.jwt_refresh_expires_in as SignOptions,
  );

  // ==========================================
  // 9. RETURN TOKENS
  // ==========================================

  return {
    accessToken,
    refreshToken,
  };
};


const forgotPassword = async (payload: IForgotPasswordPayload) => {
  const { email } = payload;

  const isUserExist = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (!isUserExist) {
    throw new AppError(httpStatus.NOT_FOUND, "User Does Not Exist!");
  }

  if (isUserExist.Status === "BLOCKED") {
    throw new AppError(httpStatus.FORBIDDEN, "User is Blocked");
  }

  if (!isUserExist.isemailVerified) {
    throw new AppError(httpStatus.FORBIDDEN, "User Not Verified");
  }

  if (isUserExist.Status === "DELETED") {
    throw new AppError(httpStatus.FORBIDDEN, "User is Deleted");
  }

  if (isUserExist.googleId && isUserExist.authProvider === "GOOGLE") {
    throw new AppError(httpStatus.BAD_REQUEST, "User Has Account With Google");
  }

  const otp = crypto.randomInt(100000, 1000000).toString();

  if (config.node_env === "development")
    console.log(`[dev] Forgot-password OTP for ${email}: ${otp}`);

  const key = `forgor-password-otp:${isUserExist.email}`;

  const expirationSeconds = 5 * 60;

  await redisClient.set(key, otp, {
    expiration: {
      type: "EX",
      value: expirationSeconds,
    },
  });

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/forgot-password.ejs",
  );

  const templateData = {
    name: isUserExist.name,
    otp,
    expirationMinutes: expirationSeconds / 60,
  };

  const html = await ejs.renderFile(tempatePath, templateData);

  await sendEmail({
    to: isUserExist.email,
    subject: "Forgot Password",
    // text : `Your OTP is ${otp}`
    // html: `<h1>Your OTP is ${otp}</h1>`
    html,
  });
};

const resetPassword = async (payload: IResetPasswordPayload) => {
  const { email, otp, newPassword } = payload;

  const isUserExist = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (!isUserExist) {
    throw new AppError(httpStatus.NOT_FOUND, "User Does Not Exist!");
  }

  if (isUserExist.Status === "BLOCKED") {
    throw new AppError(httpStatus.FORBIDDEN, "User is Blocked");
  }

  if (!isUserExist.isemailVerified) {
    throw new AppError(httpStatus.FORBIDDEN, "User Not Verified");
  }

  if ( isUserExist.Status === "DELETED") {
    throw new AppError(httpStatus.FORBIDDEN, "User is Deleted");
  }

  if (isUserExist.googleId && isUserExist.authProvider === "GOOGLE") {
    throw new AppError(httpStatus.BAD_REQUEST, "User Has Account With Google");
  }

  const key = `forgor-password-otp:${isUserExist.email}`;

  const redisOtp = await redisClient.get(key);

  if (!redisOtp) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid OTP");
  }

  if (redisOtp !== otp) {
    throw new AppError(httpStatus.BAD_REQUEST, "OTP Does Not Match");
  }

  const hashedNewPassword = await bcrypt.hash(
    newPassword,
    Number(config.bcrypt_salt_rounds),
  );

  await prisma.user.update({
    where: {
      email: isUserExist.email,
    },
    data: {
      password: hashedNewPassword,
    },
  });

  await redisClient.del([key]);

  const tempatePath = path.join(
    process.cwd(),
    "src/app/templates/reset-password-success.ejs",
  );

  const templateData = {
    name: isUserExist.name,
  };

  const html = await ejs.renderFile(tempatePath, templateData);

  await sendEmail({
    to: isUserExist.email,
    subject: "Password Changed",
    // text : `Your OTP is ${otp}`
    // html: `<h1>Your Password Is Changed</h1>`
    html,
  });
};

export const AuthService = {
  registerCitizen,
  verifyCitizenEmail,
  loginUser,
  getMe,
  refreshToken,
  googleLogin,
  forgotPassword,
  resetPassword,
};
