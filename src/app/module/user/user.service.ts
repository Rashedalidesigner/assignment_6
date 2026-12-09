import type { UploadApiResponse } from "cloudinary";
import { User } from "../../../../prisma/schema/generated/prisma/client";
import { cloudinary } from "../../lib/cloudinary";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import httpStatus from "http-status";

const uploadProfileImage = async (buffer: Buffer, userId: string) => {
  const currentUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      imageId: true,
      imageurl: true,
    },
  });

  if (!currentUser) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  const cloudinaryResult = await new Promise<UploadApiResponse>(
    (resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: "healthcare/profiles",
            resource_type: "image",
          },
          (error, result) => {
            if (error) return reject(error);

            if (!result) {
              return reject(
                new Error("No result returned from Cloudinary"),
              );
            }

            resolve(result);
          },
        )
        .end(buffer);
    },
  );

  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        imageurl: cloudinaryResult.secure_url,
        imageId: cloudinaryResult.public_id,
      },
      omit: {
        password: true,
      },
    });

    // Delete previous image after database update succeeds
    if (currentUser.imageId) {
      await cloudinary.uploader.destroy(currentUser.imageId);
    }

    return updatedUser;
  } catch (error) {
    // Clean up newly uploaded image if database update fails
    await cloudinary.uploader.destroy(cloudinaryResult.public_id);
    throw error;
  }
};

import { compare, hash } from "bcryptjs";

// Update name and phone
const updateProfile = async (
  userId: string,
  payload: {
    name?: string;
    phone?: string | null;
  },
) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  const data: {
    name?: string;
    phone?: string | null;
  } = {};

  if (payload.name !== undefined) {
    const name = payload.name.trim();

    if (!name) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Name cannot be empty",
      );
    }

    data.name = name;
  }

  if (payload.phone !== undefined) {
    data.phone = payload.phone?.trim() || null;
  }

  return prisma.user.update({
    where: { id: userId },
    data,
    omit: {
      password: true,
    },
  });
};

// Change password
const changePassword = async (
  userId: string,
  payload: {
    currentPassword: string;
    newPassword: string;
  },
) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  if (!user.password) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "This account does not have a password. Use password reset instead.",
    );
  }

  const isPasswordCorrect = await compare(
    payload.currentPassword,
    user.password,
  );

  if (!isPasswordCorrect) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "Current password is incorrect",
    );
  }

  if (payload.newPassword.length < 8) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "New password must be at least 8 characters",
    );
  }

  if (payload.currentPassword === payload.newPassword) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "New password must be different from current password",
    );
  }

  const hashedPassword = await hash(payload.newPassword, 12);

  await prisma.user.update({
    where: { id: userId },
    data: {
      password: hashedPassword,
    },
  });

  return {
    message: "Password changed successfully",
  };
};

const multpleUser = async (payload: User[]) => {
  return prisma.user.createMany({
    data: payload,
  });
};

const getAllUsers = async () => {
  return prisma.user.findMany({
    omit: {
      password: true,
    },
  });
};

const deleteUser = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  return prisma.user.delete({
    where: { id: userId },
  });
};

export const UserServices = {
  uploadProfileImage,
  updateProfile,
  changePassword,
  multpleUser,
  getAllUsers,
  deleteUser,
};