import {
  users,
  patients,
  appointments,
  comments,
  files,
  type User,
  type UpsertUser,
  type Patient,
  type InsertPatient,
  type Appointment,
  type InsertAppointment,
  type Comment,
  type InsertComment,
  type File as PatientFile,
  type InsertFile,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, ne } from "drizzle-orm";
import { ObjectStorageService } from "./objectStorage";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  getAllPatients(): Promise<Patient[]>;
  getPatientsByTherapist(therapistId: string): Promise<Patient[]>;
  getPatient(id: string): Promise<Patient | undefined>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  updatePatient(id: string, patient: Partial<InsertPatient>): Promise<Patient | undefined>;
  deletePatient(id: string): Promise<boolean>;
  
  getAllAppointments(): Promise<Appointment[]>;
  getAppointmentsByTherapist(therapistId: string): Promise<Appointment[]>;
  getAppointmentsByPatient(patientId: string): Promise<Appointment[]>;
  getAppointmentById(id: string): Promise<Appointment | undefined>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined>;
  deleteAppointment(id: string): Promise<boolean>;
  
  getCommentsByPatient(patientId: string): Promise<Comment[]>;
  getCommentById(id: string): Promise<Comment | undefined>;
  createComment(comment: InsertComment): Promise<Comment>;
  deleteComment(id: string): Promise<boolean>;
  
  getFilesByPatient(patientId: string): Promise<PatientFile[]>;
  getFilesByAppointment(appointmentId: string): Promise<PatientFile[]>;
  getFileById(id: string): Promise<PatientFile | undefined>;
  createFile(file: InsertFile): Promise<PatientFile>;
  deleteFile(id: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  private objectStorage: ObjectStorageService | null;

  constructor(objectStorage?: ObjectStorageService) {
    this.objectStorage = objectStorage || null;
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // Try to insert/update by id first
    try {
      const [user] = await db
        .insert(users)
        .values(userData)
        .onConflictDoUpdate({
          target: users.id,
          set: {
            ...userData,
            updatedAt: new Date(),
          },
        })
        .returning();
      return user;
    } catch (error: any) {
      // If we get a unique constraint error on email, it means there's already a user
      // with this email but different id. For test scenarios, we'll update the old user's
      // email to free it up, then insert the new user.
      if (error?.code === '23505' && error?.constraint === 'users_email_unique') {
        if (userData.email) {
          // Update existing user with this email to have a timestamped email
          await db
            .update(users)
            .set({ email: `${userData.email}.${Date.now()}@archived` })
            .where(
              and(
                eq(users.email, userData.email),
                ne(users.id, userData.id)
              )
            );
          
          // Now retry the insert
          const [user] = await db
            .insert(users)
            .values(userData)
            .onConflictDoUpdate({
              target: users.id,
              set: {
                ...userData,
                updatedAt: new Date(),
              },
            })
            .returning();
          return user;
        }
      }
      throw error;
    }
  }

  async getAllPatients(): Promise<Patient[]> {
    return await db.select().from(patients).orderBy(desc(patients.createdAt));
  }

  async getPatientsByTherapist(therapistId: string): Promise<Patient[]> {
    return await db
      .select()
      .from(patients)
      .where(eq(patients.therapistId, therapistId))
      .orderBy(desc(patients.createdAt));
  }

  async getPatient(id: string): Promise<Patient | undefined> {
    const [patient] = await db.select().from(patients).where(eq(patients.id, id));
    return patient;
  }

  async createPatient(patientData: InsertPatient): Promise<Patient> {
    const [patient] = await db
      .insert(patients)
      .values(patientData)
      .returning();
    return patient;
  }

  async updatePatient(id: string, patientData: Partial<InsertPatient>): Promise<Patient | undefined> {
    const [patient] = await db
      .update(patients)
      .set({ ...patientData, updatedAt: new Date() })
      .where(eq(patients.id, id))
      .returning();
    return patient;
  }

  async deletePatient(id: string): Promise<boolean> {
    let filePaths: string[] = [];
    
    const success = await db.transaction(async (tx) => {
      const patientFiles = await tx.select().from(files).where(eq(files.patientId, id));
      filePaths = patientFiles.map((f) => f.objectPath);

      await tx.delete(files).where(eq(files.patientId, id));
      await tx.delete(comments).where(eq(comments.patientId, id));
      await tx.delete(appointments).where(eq(appointments.patientId, id));
      const result = await tx.delete(patients).where(eq(patients.id, id));

      return result.rowCount !== null && result.rowCount > 0;
    });

    if (success && this.objectStorage && filePaths.length > 0) {
      try {
        await this.objectStorage.deleteFileObjects(filePaths);
      } catch (error) {
        console.error("Failed to delete patient file objects from storage:", error);
      }
    }

    return success;
  }

  async getAllAppointments(): Promise<Appointment[]> {
    return await db.select().from(appointments).orderBy(desc(appointments.dateTime));
  }

  async getAppointmentsByTherapist(therapistId: string): Promise<Appointment[]> {
    return await db
      .select()
      .from(appointments)
      .where(eq(appointments.therapistId, therapistId))
      .orderBy(desc(appointments.dateTime));
  }

  async getAppointmentsByPatient(patientId: string): Promise<Appointment[]> {
    return await db
      .select()
      .from(appointments)
      .where(eq(appointments.patientId, patientId))
      .orderBy(desc(appointments.dateTime));
  }

  async getAppointmentById(id: string): Promise<Appointment | undefined> {
    const [appointment] = await db
      .select()
      .from(appointments)
      .where(eq(appointments.id, id));
    return appointment;
  }

  async createAppointment(appointmentData: InsertAppointment): Promise<Appointment> {
    const [appointment] = await db
      .insert(appointments)
      .values(appointmentData)
      .returning();
    return appointment;
  }

  async updateAppointment(id: string, appointmentData: Partial<InsertAppointment>): Promise<Appointment | undefined> {
    const [appointment] = await db
      .update(appointments)
      .set(appointmentData)
      .where(eq(appointments.id, id))
      .returning();
    return appointment;
  }

  async deleteAppointment(id: string): Promise<boolean> {
    const result = await db.delete(appointments).where(eq(appointments.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getCommentsByPatient(patientId: string): Promise<Comment[]> {
    return await db
      .select()
      .from(comments)
      .where(eq(comments.patientId, patientId))
      .orderBy(desc(comments.createdAt));
  }

  async getCommentById(id: string): Promise<Comment | undefined> {
    const [comment] = await db
      .select()
      .from(comments)
      .where(eq(comments.id, id));
    return comment;
  }

  async createComment(commentData: InsertComment): Promise<Comment> {
    const [comment] = await db
      .insert(comments)
      .values(commentData)
      .returning();
    return comment;
  }

  async deleteComment(id: string): Promise<boolean> {
    const result = await db.delete(comments).where(eq(comments.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getFilesByPatient(patientId: string): Promise<PatientFile[]> {
    return await db
      .select()
      .from(files)
      .where(eq(files.patientId, patientId))
      .orderBy(desc(files.createdAt));
  }

  async getFilesByAppointment(appointmentId: string): Promise<PatientFile[]> {
    return await db
      .select()
      .from(files)
      .where(eq(files.appointmentId, appointmentId))
      .orderBy(desc(files.createdAt));
  }

  async getFileById(id: string): Promise<PatientFile | undefined> {
    const [file] = await db
      .select()
      .from(files)
      .where(eq(files.id, id));
    return file;
  }

  async createFile(fileData: InsertFile): Promise<PatientFile> {
    if (fileData.appointmentId) {
      const [appointment] = await db
        .select()
        .from(appointments)
        .where(eq(appointments.id, fileData.appointmentId));
      
      if (!appointment) {
        throw new Error("Appointment not found");
      }
      
      if (appointment.patientId !== fileData.patientId) {
        throw new Error("Appointment does not belong to this patient");
      }
    }
    
    const [file] = await db
      .insert(files)
      .values(fileData)
      .returning();
    return file;
  }

  async deleteFile(id: string): Promise<boolean> {
    return await db.transaction(async (tx) => {
      const [file] = await tx.select().from(files).where(eq(files.id, id));
      
      if (!file) {
        return false;
      }

      if (this.objectStorage && file.objectPath) {
        try {
          await this.objectStorage.deleteObject(file.objectPath);
        } catch (error) {
          console.error(`Failed to delete object ${file.objectPath}:`, error);
          throw error;
        }
      }

      const result = await tx.delete(files).where(eq(files.id, id));
      return result.rowCount !== null && result.rowCount > 0;
    });
  }
}

const objectStorageService = new ObjectStorageService();
export const storage = new DatabaseStorage(objectStorageService);
