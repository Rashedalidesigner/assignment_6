export interface Complaint {
  id: string;
  title: string;
  description: string;
  priority:  "LOW"|"NORMAL"|"HIGH"|"URGENT";
  citizenId: string;
  zoneId: string;
  imageId: string;
  latitude: string;
  longitude: string;
}

export interface ComplaintUser {
  name: string;
  email: string;
  role: string;
  id: string;
}
