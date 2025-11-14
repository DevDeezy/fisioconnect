import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import {
  insertPatientSchema,
  insertAppointmentSchema,
  insertCommentSchema,
  insertFileSchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);

  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.get("/api/patients", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const patients = await storage.getPatientsByTherapist(therapistId);
      res.json(patients);
    } catch (error) {
      console.error("Error fetching patients:", error);
      res.status(500).json({ message: "Failed to fetch patients" });
    }
  });

  app.get("/api/patients/:id", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const patient = await storage.getPatient(req.params.id);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (patient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      res.json(patient);
    } catch (error) {
      console.error("Error fetching patient:", error);
      res.status(500).json({ message: "Failed to fetch patient" });
    }
  });

  app.post("/api/patients", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const bodyData = {
        ...req.body,
        therapistId,
      };
      const validatedData = insertPatientSchema.parse(bodyData);
      const patient = await storage.createPatient(validatedData);
      res.json(patient);
    } catch (error) {
      console.error("Error creating patient:", error);
      res.status(400).json({ message: "Failed to create patient" });
    }
  });

  app.put("/api/patients/:id", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const existingPatient = await storage.getPatient(req.params.id);
      if (!existingPatient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (existingPatient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      // Remove therapistId from body to prevent client from changing it
      const { therapistId: _, ...bodyWithoutTherapistId } = req.body;
      const validatedData = insertPatientSchema.partial().parse(bodyWithoutTherapistId);
      const patient = await storage.updatePatient(req.params.id, validatedData);
      res.json(patient);
    } catch (error) {
      console.error("Error updating patient:", error);
      res.status(400).json({ message: "Failed to update patient" });
    }
  });

  app.delete("/api/patients/:id", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const existingPatient = await storage.getPatient(req.params.id);
      if (!existingPatient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (existingPatient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const success = await storage.deletePatient(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting patient:", error);
      res.status(500).json({ message: "Failed to delete patient" });
    }
  });

  app.get("/api/appointments", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const appointments = await storage.getAppointmentsByTherapist(therapistId);
      res.json(appointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.get("/api/appointments/:patientId", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const patient = await storage.getPatient(req.params.patientId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (patient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const appointments = await storage.getAppointmentsByPatient(req.params.patientId);
      res.json(appointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });

  app.post("/api/appointments", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const patient = await storage.getPatient(req.body.patientId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (patient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const validatedData = insertAppointmentSchema.parse({
        ...req.body,
        therapistId,
        dateTime: new Date(req.body.dateTime),
      });
      const appointment = await storage.createAppointment(validatedData);
      res.json(appointment);
    } catch (error) {
      console.error("Error creating appointment:", error);
      res.status(400).json({ message: "Failed to create appointment" });
    }
  });

  app.put("/api/appointments/:id", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const existingAppointment = await storage.getAppointmentById(req.params.id);
      if (!existingAppointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      if (existingAppointment.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // If client is trying to change patientId, validate the new patient belongs to this therapist
      if (req.body.patientId && req.body.patientId !== existingAppointment.patientId) {
        const newPatient = await storage.getPatient(req.body.patientId);
        if (!newPatient || newPatient.therapistId !== therapistId) {
          return res.status(403).json({ message: "Cannot assign appointment to another therapist's patient" });
        }
      }
      
      // Remove therapistId from body to prevent client from changing it
      const { therapistId: _, ...bodyWithoutTherapistId } = req.body;
      const dataToValidate = {
        ...bodyWithoutTherapistId,
        ...(bodyWithoutTherapistId.dateTime && { dateTime: new Date(bodyWithoutTherapistId.dateTime) })
      };
      const validatedData = insertAppointmentSchema.partial().parse(dataToValidate);
      const appointment = await storage.updateAppointment(req.params.id, validatedData);
      res.json(appointment);
    } catch (error) {
      console.error("Error updating appointment:", error);
      res.status(400).json({ message: "Failed to update appointment" });
    }
  });

  app.delete("/api/appointments/:id", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const existingAppointment = await storage.getAppointmentById(req.params.id);
      if (!existingAppointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      if (existingAppointment.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const success = await storage.deleteAppointment(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting appointment:", error);
      res.status(500).json({ message: "Failed to delete appointment" });
    }
  });

  app.get("/api/comments/:patientId", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const patient = await storage.getPatient(req.params.patientId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (patient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const comments = await storage.getCommentsByPatient(req.params.patientId);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  app.post("/api/comments", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const bodyData = {
        ...req.body,
        userId: therapistId,
      };
      const validatedData = insertCommentSchema.parse(bodyData);
      
      const patient = await storage.getPatient(validatedData.patientId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (patient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const comment = await storage.createComment(validatedData);
      res.json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(400).json({ message: "Failed to create comment" });
    }
  });

  app.delete("/api/comments/:id", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const comment = await storage.getCommentById(req.params.id);
      if (!comment) {
        return res.status(404).json({ message: "Comment not found" });
      }
      const patient = await storage.getPatient(comment.patientId);
      if (!patient || patient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const success = await storage.deleteComment(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting comment:", error);
      res.status(500).json({ message: "Failed to delete comment" });
    }
  });

  app.get("/api/files/patient/:patientId", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const patient = await storage.getPatient(req.params.patientId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (patient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const files = await storage.getFilesByPatient(req.params.patientId);
      res.json(files);
    } catch (error) {
      console.error("Error fetching files:", error);
      res.status(500).json({ message: "Failed to fetch files" });
    }
  });

  app.get("/api/files/appointment/:appointmentId", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const appointment = await storage.getAppointmentById(req.params.appointmentId);
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      if (appointment.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const files = await storage.getFilesByAppointment(req.params.appointmentId);
      res.json(files);
    } catch (error) {
      console.error("Error fetching appointment files:", error);
      res.status(500).json({ message: "Failed to fetch appointment files" });
    }
  });

  app.post("/api/files", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const bodyData = {
        ...req.body,
        userId: therapistId,
      };
      const validatedData = insertFileSchema.parse(bodyData);
      
      const patient = await storage.getPatient(validatedData.patientId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      if (patient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const file = await storage.createFile(validatedData);
      res.json(file);
    } catch (error) {
      console.error("Error creating file:", error);
      if (error instanceof Error) {
        if (error.message.includes("Appointment not found")) {
          return res.status(404).json({ message: "Appointment not found" });
        }
        if (error.message.includes("does not belong to this patient")) {
          return res.status(400).json({ message: "Appointment does not belong to this patient" });
        }
      }
      res.status(400).json({ message: "Failed to create file" });
    }
  });

  app.delete("/api/files/:id", isAuthenticated, async (req: any, res) => {
    try {
      const therapistId = req.user.claims.sub;
      const file = await storage.getFileById(req.params.id);
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }
      const patient = await storage.getPatient(file.patientId);
      if (!patient || patient.therapistId !== therapistId) {
        return res.status(403).json({ message: "Access denied" });
      }
      const success = await storage.deleteFile(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting file:", error);
      res.status(500).json({ message: "Failed to delete file" });
    }
  });

  app.get("/objects/:objectPath(*)", isAuthenticated, async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
  });

  app.put("/api/files/acl", isAuthenticated, async (req: any, res) => {
    if (!req.body.fileURL) {
      return res.status(400).json({ error: "fileURL is required" });
    }

    const userId = req.user?.claims?.sub;

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.fileURL,
        {
          owner: userId,
          visibility: "private",
        },
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting file ACL:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
