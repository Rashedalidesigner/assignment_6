import { prisma } from "../../lib/prisma";
import { IUser, Staff } from "./staff.interface";
import { transporter } from "../../lib/nodemailer";
import config from "../../config";
import ejs from "ejs";
import path from "path";
import { cloudinary } from "../../lib/cloudinary";
import { UploadApiResponse } from "cloudinary";
import generateRandomPassword from "../../utils/randomPassword";
import bcrypt from "bcryptjs";

// Get all staff
const getStaff = async () => {
  const result = await prisma.departmentMembership.findMany({
    include: {
      user: true,
      department: true,
    },
  });

  return result;
};

// Apply for staff
const staffApplay = async (payload: Staff, file: Buffer) => {
  const { name, email, departmentId, address, departmentRole } = payload;

  if (!file || !Buffer.isBuffer(file)) {
    throw new Error("Invalid resume file");
  }

  // Check existing user
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("An account with this email already exists");
  }

  // Upload resume to Cloudinary
  const resumeUpload = await new Promise<UploadApiResponse>(
    (resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "citycare/staff-resumes",
          resource_type: "raw",
        },
        (error, result) => {
          if (error) {
            return reject(error);
          }

          if (!result) {
            return reject(new Error("Cloudinary upload failed"));
          }

          resolve(result);
        },
      );

      uploadStream.end(file);
    },
  );

  // Create user and staff profile
  try {
    const result = await prisma.user.create({
      data: {
        name,
        email,
        role: departmentRole,
        staff: {
          create: {
            departmentId,
            resumeId: resumeUpload.secure_url,
            address,
          },
        },
      },

      include: {
        staff: {
          include: {
            department: true,
          },
        },
      },
    });

    return result;
  } catch (error) {
    // Remove uploaded file if database creation fails
    await cloudinary.uploader.destroy(resumeUpload.public_id, {
      resource_type: "raw",
    });

    throw error;
  }
};

// Approve or reject staff
const ApproviedStaff = async (id: string, status: string, user: IUser) => {
  // console.log(id)
  const staff = await prisma.departmentMembership.findUnique({
    where: { id },
    include: {
      user: true,
    },
  });

  if (!staff || !staff.user) {
    throw new Error("Staff application not found");
  }

  if (user.role == "CITY_ADMIN") {
    if (status === "REJECTED") {
      const templatePath = path.join(
        process.cwd(),
        "src/app/templates/staff-application-rejected.ejs",
      );

      const html = await ejs.renderFile(templatePath, {
        fullName: staff.user.name,
        companyName: "City Complaint and Services",
        rejectionReason: "Your submitted information could not be verified.",
      });

      const result = await prisma.user.update({
        where: { id },
        data: { status },
      });

      await transporter.sendMail({
        from: config.email_sender,
        to: staff.user.email,
        subject: "Staff Application Update",
        html,
      });

      return result;
    }
    // Approve application
    if (status === "APROVED") {
      const password = generateRandomPassword();

      const hashedPassword = await bcrypt.hash(
        password,
        Number(config.bcrypt_salt_rounds),
      );

      const result = await prisma.user.update({
        where: { id: staff.userId },
        data: {
          Status: "ACTIVE",
          isemailVerified: true,
          password: hashedPassword,
        },
      });

      const templatePath = path.join(
        process.cwd(),
        "src/app/templates/staff-aproved-email.ejs",
      );

      const html = await ejs.renderFile(templatePath, {
        fullName: result.name,
        email: result.email,
        role: result.role,
        temporaryPassword: password,
        loginUrl: "http://localhost:3000/login",
        companyName: "City Complaint and Services",
      });

      await transporter.sendMail({
        from: config.email_sender,
        to: result.email,
        subject: "Your Staff Application Has Been Approved",
        html,
      });

      return {
        message: "Staff application approved successfully",
      };
    }
  }
  if (user.role == "ZONE_HEAD") {
    if (staff.user.role == "ZONE_HEAD") {
      throw new Error("You not Approvied or Rejected Zone Head");
    }

    if (status === "REJECTED") {
      const templatePath = path.join(
        process.cwd(),
        "src/app/templates/staff-application-rejected.ejs",
      );

      const html = await ejs.renderFile(templatePath, {
        fullName: staff.user.name,
        companyName: "City Complaint and Services",
        rejectionReason: "Your submitted information could not be verified.",
      });

      const result = await prisma.user.update({
        where: { id },
        data: { status },
      });

      await transporter.sendMail({
        from: config.email_sender,
        to: staff.user.email,
        subject: "Staff Application Update",
        html,
      });

      return result;
    }
    // Approve application
    if (status === "APROVED") {
      const password = generateRandomPassword();

      const hashedPassword = await bcrypt.hash(
        password,
        Number(config.bcrypt_salt_rounds),
      );

      const result = await prisma.user.update({
        where: { id: staff.userId },
        data: {
          Status: "ACTIVE",
          isemailVerified: true,
          password: hashedPassword,
        },
      });

      const templatePath = path.join(
        process.cwd(),
        "src/app/templates/staff-aproved-email.ejs",
      );

      const html = await ejs.renderFile(templatePath, {
        fullName: result.name,
        email: result.email,
        role: result.role,
        temporaryPassword: password,
        loginUrl: "http://localhost:3000/login",
        companyName: "City Complaint and Services",
      });

      await transporter.sendMail({
        from: config.email_sender,
        to: result.email,
        subject: "Your Staff Application Has Been Approved",
        html,
      });

      return {
        message: "Staff application approved successfully",
      };
    }
  }

  if (user.role == "STAFF") {
    throw new Error("You Are Not Approvied Anyone")
  }
  if(user.role=="FIELD_OFFICER"){
    throw new Error("You Are Not Approvied Anyone");
  }
};

const createMultipleStaff = async (
  staff: NonNullable<
    NonNullable<
      Parameters<typeof prisma.departmentMembership.createMany>[0]
    >["data"]
  >,
) => {
  return prisma.departmentMembership.createMany({
    data: staff,
  });
};

const deleteStaff = async (id: string) => {
  const result = await prisma.departmentMembership.delete({
    where: { id },
    include: {
      user: true,
    },
  });

  return result;
};

export const StaffServices = {
  getStaff,
  staffApplay,
  createMultipleStaff,
  ApproviedStaff,
  deleteStaff,
};
