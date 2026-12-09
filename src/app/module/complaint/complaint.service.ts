
import { UploadApiResponse } from "cloudinary";
import { prisma } from "../../lib/prisma";
import { Complaint } from "./complaint.interface";
import { cloudinary } from "../../lib/cloudinary";

const getComplaint = async (userId: string, role: string) => {
  let whereCondition: any = {};

  // Admin can see all complaints
  if (role === "SUPER_ADMIN" || role === "CITY_ADMIN") {
    whereCondition = {};
  }

  // Staff can see complaints from their assigned zone
  else if (role === "DEPARTMENT_STAFF") {
    const staff = await prisma.departmentMembership.findFirst({
      where: {
        userId,
        status: "APPROVED",
      },
      select: {
        zoneId: true,
      },
    });

    if (!staff?.zoneId) {
      return [];
    }

    whereCondition = {
      zoneId: staff.zoneId,
    };
  }

  // Technician can see complaints from their assigned zone
  else if (role === "TECHNICIAN") {
    const technician = await prisma.technician.findFirst({
      where: {
        userId,
      },
      select: {
        zoneId: true,
      },
    });

    if (!technician?.zoneId) {
      return [];
    }

    whereCondition = {
      zoneId: technician.zoneId,
    };
  } else {
    throw new Error("You are not authorized to view complaints");
  }

  const result = await prisma.complaint.findMany({
    where: whereCondition,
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

// Get only the authenticated citizen's complaints
const getMyComplaints = async (userId: string) => {
  const result = await prisma.complaint.findMany({
    where: {
      citizenId: userId,
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      zone: true,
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
  getMyComplaints,
  createComplaint,
  deleteComplaint,
};
