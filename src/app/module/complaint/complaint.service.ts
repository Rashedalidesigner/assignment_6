
import { UploadApiResponse } from "cloudinary";
import { prisma } from "../../lib/prisma";
import { Complaint } from "./complaint.interface";
import { cloudinary } from "../../lib/cloudinary";

const getComplaint = async () => {
  const result = await prisma.complaint.findMany({
    orderBy: {
      createdAt: "desc",
    },
    include: {
      zone: true,
      citizen: true,
      attachments: true,
      feedback: true,
      assignment: true,
    },
  });

  return result;
};

const createComplaint = async (
  id: string,
  payload: Complaint,
  buffer?: Buffer
) => {
  const {
    title,
    description,
    zoneId,
    priority,
    longitude,
    latitude,
  } = payload;

  let imageUrl = "";

  // Upload image to Cloudinary only if an image is provided
  if (buffer) {
    const cloudinaryResult = await new Promise<UploadApiResponse>(
      (resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            {
              folder: "citycare/complaints",
              resource_type: "image",
            },
            (error, result) => {
              if (error) return reject(error);

              if (!result) {
                return reject(
                  new Error("No result returned from Cloudinary")
                );
              }

              resolve(result);
            }
          )
          .end(buffer);
      }
    );

    imageUrl = cloudinaryResult.secure_url;
  }

  const result = await prisma.complaint.create({
    data: {
      title,
      description,
      zoneId,
      citizenId: id,
      imageId: imageUrl,
      priority,
      latitude,
      longitude,
    },
  });

  return result;
};

const deleteComplaint = async (id: string) => {
  const result = await prisma.complaint.delete({
    where: {
      id,
    },
  });

  return result;
};

export const ComplaintServices = {
  getComplaint,
  createComplaint,
  deleteComplaint,
};
