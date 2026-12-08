import type { UploadApiResponse } from "cloudinary";
import { cloudinary } from "../../lib/cloudinary";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import httpStatus from "http-status";
import { User } from "../../../../prisma/schema/generated/prisma/client";

const uploadProfileImage = async (buffer: Buffer, userId: string) => {

	const currentUser = await prisma.user.findUnique({
		where: {
			id: userId,
		},
		select: {
			imageId: true,
			imageUrl: true,
		},
	});

	const cloudinaryResult = await new Promise<UploadApiResponse>(
		(resolve, reject) => {
			cloudinary.uploader
				.upload_stream(
					{
						resource_type: "auto",
					},

					async (error, result) => {
						if (error) {
							return reject(error);
						}

						if (!result) {
							return reject(new Error("No result returned from Cloudinary"));
						}

						resolve(result);
					},
				)
				.end(buffer);
		},
	);

	const updatedUser = await prisma.user.update({
		where: {
			id: userId,
		},

		data: {
			imageUrl: cloudinaryResult.secure_url,
			imagePublicId: cloudinaryResult.public_id,
		},

		omit: {
			password: true,
		},
	});

	if (currentUser?.imageId && currentUser.imageUrl) {
		await cloudinary.uploader.destroy(currentUser.imageId);
	}

	return updatedUser;
};

const multpleUser = async (payload:User[])=>{
	const alluser = await prisma.user.createMany({
		data:payload
	});
	return alluser;
};

const getAllUsers = async () => {
  const users = await prisma.user.findMany();

  return users;
};

const deleteUser = async (userId: string) => {
	const user = await prisma.user.findUnique({
		where: {
			id: userId,
		},
	});

	if (!user) {
		throw new AppError(httpStatus.NOT_FOUND, "User not found");
	}

	const deletedUser = await prisma.user.delete({
		where: {
			id: userId,
		},
	});

	return deletedUser;
};

export const UserServices = {
	uploadProfileImage,
	multpleUser,
	getAllUsers,
	deleteUser,
};
