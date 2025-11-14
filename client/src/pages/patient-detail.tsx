import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, User, Calendar, FileText, MessageSquare, Plus, Mail, Phone, MapPin, Download, Edit2, X, Upload } from "lucide-react";
import { format, parseISO } from "date-fns";
import { pt } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCommentSchema, insertAppointmentSchema, type Patient, type Appointment, type Comment, type File as PatientFile, type InsertComment, type InsertAppointment } from "@shared/schema";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";
import { z } from "zod";

const appointmentFormSchema = insertAppointmentSchema.omit({ therapistId: true }).extend({
  dateTime: z.coerce.date(),
});

const appointmentTypes = [
  "Consulta Inicial",
  "Consulta de Retorno",
  "Avaliação",
  "Tratamento",
  "Sessão de Fisioterapia",
];

const durations = [30, 45, 60, 90, 120];

export default function PatientDetail() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [, params] = useRoute("/pacientes/:id");
  const patientId = params?.id;
  const [isCommentDialogOpen, setIsCommentDialogOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [appointmentFilesDialogId, setAppointmentFilesDialogId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Não autorizado",
        description: "A fazer login novamente...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: patient } = useQuery<Patient>({
    queryKey: ["/api/patients", patientId],
    enabled: !!patientId,
  });

  const { data: appointments = [] } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments", patientId],
    enabled: !!patientId,
  });

  const { data: comments = [] } = useQuery<Comment[]>({
    queryKey: ["/api/comments", patientId],
    enabled: !!patientId,
  });

  const { data: files = [] } = useQuery<PatientFile[]>({
    queryKey: ["/api/files/patient", patientId],
    enabled: !!patientId,
  });

  const commentForm = useForm<InsertComment>({
    resolver: zodResolver(insertCommentSchema),
    defaultValues: {
      patientId: patientId || "",
      userId: "",
      content: "",
    },
  });

  const appointmentForm = useForm({
    resolver: zodResolver(appointmentFormSchema),
    defaultValues: {
      patientId: patientId || "",
      dateTime: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      duration: 60,
      type: "",
      status: "scheduled",
      notes: "",
    },
  });

  useEffect(() => {
    if (editingAppointment) {
      appointmentForm.reset({
        patientId: editingAppointment.patientId,
        dateTime: format(new Date(editingAppointment.dateTime), "yyyy-MM-dd'T'HH:mm"),
        duration: editingAppointment.duration,
        type: editingAppointment.type,
        status: editingAppointment.status,
        notes: editingAppointment.notes || "",
      });
    }
  }, [editingAppointment, appointmentForm]);

  const createCommentMutation = useMutation({
    mutationFn: async (data: InsertComment) => {
      return await apiRequest("POST", "/api/comments", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/comments", patientId] });
      toast({
        title: "Sucesso",
        description: "Comentário adicionado",
      });
      setIsCommentDialogOpen(false);
      commentForm.reset();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Não autorizado",
          description: "A fazer login novamente...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erro",
        description: "Não foi possível adicionar comentário",
        variant: "destructive",
      });
    },
  });

  const updateAppointmentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertAppointment> }) => {
      return await apiRequest("PUT", `/api/appointments/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments", patientId] });
      toast({
        title: "Sucesso",
        description: "Consulta atualizada",
      });
      setEditingAppointment(null);
      appointmentForm.reset();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Não autorizado",
          description: "A fazer login novamente...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erro",
        description: "Não foi possível atualizar a consulta",
        variant: "destructive",
      });
    },
  });

  const cancelAppointmentMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("PUT", `/api/appointments/${id}`, { status: "cancelled" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments", patientId] });
      toast({
        title: "Sucesso",
        description: "Consulta cancelada",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Não autorizado",
          description: "A fazer login novamente...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erro",
        description: "Não foi possível cancelar a consulta",
        variant: "destructive",
      });
    },
  });

  const handleFileUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/objects/upload", {});
    const data = await response.json() as { uploadURL: string };
    return {
      method: "PUT" as const,
      url: data.uploadURL,
    };
  };

  const handleFileUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (!result.successful || result.successful.length === 0) return;

    const file = result.successful[0];
    const fileData = {
      patientId,
      userId: user?.id || "",
      fileName: file.name,
      fileSize: file.size || 0,
      fileType: file.type || "application/octet-stream",
      category: "Outros",
      objectPath: (file as any).uploadURL,
    };

    try {
      await apiRequest("POST", "/api/files", fileData);
      queryClient.invalidateQueries({ queryKey: ["/api/files/patient", patientId] });
      toast({
        title: "Sucesso",
        description: "Ficheiro enviado com sucesso",
      });
    } catch (error) {
      if (error instanceof Error && isUnauthorizedError(error)) {
        toast({
          title: "Não autorizado",
          description: "A fazer login novamente...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erro",
        description: "Não foi possível guardar o ficheiro",
        variant: "destructive",
      });
    }
  };

  const handleAppointmentFileUploadComplete = async (appointmentId: string, result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (!result.successful || result.successful.length === 0) return;

    const file = result.successful[0];
    const fileData = {
      patientId,
      appointmentId,
      userId: user?.id || "",
      fileName: file.name,
      fileSize: file.size || 0,
      fileType: file.type || "application/octet-stream",
      category: "Consulta",
      objectPath: (file as any).uploadURL,
    };

    try {
      await apiRequest("POST", "/api/files", fileData);
      queryClient.invalidateQueries({ queryKey: ["/api/files/appointment", appointmentId] });
      toast({
        title: "Sucesso",
        description: "Ficheiro anexado à consulta",
      });
    } catch (error) {
      if (error instanceof Error && isUnauthorizedError(error)) {
        toast({
          title: "Não autorizado",
          description: "A fazer login novamente...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erro",
        description: "Não foi possível anexar o ficheiro",
        variant: "destructive",
      });
    }
  };

  if (isLoading || !isAuthenticated || !patient) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">A carregar...</p>
        </div>
      </div>
    );
  }

  const age = patient.dateOfBirth
    ? Math.floor((new Date().getTime() - new Date(patient.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/pacientes">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-semibold" data-testid="text-patient-name">
              {patient.name}
            </h1>
            <Badge variant={patient.status === "active" ? "default" : "secondary"}>
              {patient.status === "active" ? "Ativo" : "Arquivado"}
            </Badge>
          </div>
          {age && (
            <p className="text-muted-foreground mt-1">{age} anos</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {patient.email && (
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <Mail className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium text-sm">{patient.email}</p>
              </div>
            </CardContent>
          </Card>
        )}
        {patient.phone && (
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <Phone className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Telefone</p>
                <p className="font-medium text-sm">{patient.phone}</p>
              </div>
            </CardContent>
          </Card>
        )}
        {patient.address && (
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <MapPin className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Morada</p>
                <p className="font-medium text-sm line-clamp-1">{patient.address}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Tabs defaultValue="info" className="space-y-4">
        <TabsList>
          <TabsTrigger value="info" data-testid="tab-info">Informações</TabsTrigger>
          <TabsTrigger value="appointments" data-testid="tab-appointments">
            Histórico de Consultas ({appointments.length})
          </TabsTrigger>
          <TabsTrigger value="files" data-testid="tab-files">
            Ficheiros ({files.length})
          </TabsTrigger>
          <TabsTrigger value="comments" data-testid="tab-comments">
            Comentários ({comments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informação Clínica</CardTitle>
            </CardHeader>
            <CardContent>
              {patient.medicalInfo ? (
                <p className="text-sm whitespace-pre-wrap">{patient.medicalInfo}</p>
              ) : (
                <p className="text-sm text-muted-foreground">Sem informação clínica registada</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notas</CardTitle>
            </CardHeader>
            <CardContent>
              {patient.notes ? (
                <p className="text-sm whitespace-pre-wrap">{patient.notes}</p>
              ) : (
                <p className="text-sm text-muted-foreground">Sem notas registadas</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appointments">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Histórico de Consultas</CardTitle>
              <Link href="/agenda">
                <Button size="sm" data-testid="button-new-appointment">
                  <Plus className="w-4 h-4 mr-2" />
                  Nova Consulta
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {appointments.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Sem consultas registadas</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {appointments
                    .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime())
                    .map((apt) => (
                      <div
                        key={apt.id}
                        className="flex items-start gap-4 p-4 rounded-lg border"
                        data-testid={`appointment-${apt.id}`}
                      >
                        <div className="flex-shrink-0 w-16 text-center">
                          <p className="text-sm font-medium">
                            {format(new Date(apt.dateTime), "dd MMM", { locale: pt })}
                          </p>
                          <p className="text-xs text-muted-foreground font-mono">
                            {format(new Date(apt.dateTime), "HH:mm")}
                          </p>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <h4 className="font-medium">{apt.type}</h4>
                            <Badge variant="outline" className="text-xs">
                              {apt.duration} min
                            </Badge>
                            <Badge
                              variant={
                                apt.status === "completed" ? "default" :
                                apt.status === "cancelled" ? "destructive" :
                                "secondary"
                              }
                              className="text-xs"
                            >
                              {apt.status === "completed" ? "Concluída" :
                               apt.status === "scheduled" ? "Agendada" :
                               apt.status === "cancelled" ? "Cancelada" :
                               apt.status}
                            </Badge>
                          </div>
                          {apt.notes && (
                            <p className="text-sm text-muted-foreground mb-2">{apt.notes}</p>
                          )}
                          <div className="flex gap-2 mt-2 flex-wrap">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingAppointment(apt)}
                              data-testid={`button-edit-appointment-${apt.id}`}
                            >
                              <Edit2 className="w-3 h-3 mr-1" />
                              Editar
                            </Button>
                            {apt.status !== "cancelled" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => cancelAppointmentMutation.mutate(apt.id)}
                                disabled={cancelAppointmentMutation.isPending}
                                data-testid={`button-cancel-appointment-${apt.id}`}
                              >
                                <X className="w-3 h-3 mr-1" />
                                Cancelar
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setAppointmentFilesDialogId(apt.id)}
                              data-testid={`button-files-appointment-${apt.id}`}
                            >
                              <Upload className="w-3 h-3 mr-1" />
                              Ficheiros
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="files">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Ficheiros</CardTitle>
              <ObjectUploader
                maxNumberOfFiles={1}
                maxFileSize={10485760}
                onGetUploadParameters={handleFileUploadParameters}
                onComplete={handleFileUploadComplete}
              >
                <Plus className="w-4 h-4 mr-2" />
                Upload Ficheiro
              </ObjectUploader>
            </CardHeader>
            <CardContent>
              {files.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">Sem ficheiros enviados</p>
                  <ObjectUploader
                    maxNumberOfFiles={1}
                    maxFileSize={10485760}
                    onGetUploadParameters={handleFileUploadParameters}
                    onComplete={handleFileUploadComplete}
                    buttonClassName="mx-auto"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Enviar Primeiro Ficheiro
                  </ObjectUploader>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="p-4 rounded-lg border hover-elevate"
                      data-testid={`file-${file.id}`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <FileText className="w-8 h-8 text-muted-foreground" />
                        <Badge variant="outline" className="text-xs">
                          {file.category}
                        </Badge>
                      </div>
                      <h4 className="font-medium text-sm mb-1 truncate">{file.fileName}</h4>
                      <p className="text-xs text-muted-foreground mb-2">
                        {(file.fileSize / 1024).toFixed(1)} KB
                      </p>
                      <p className="text-xs text-muted-foreground mb-3">
                        {format(new Date(file.createdAt), "dd MMM yyyy", { locale: pt })}
                      </p>
                      <a href={file.objectPath} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="w-full" data-testid={`button-download-${file.id}`}>
                          <Download className="w-4 h-4 mr-2" />
                          Download
                        </Button>
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comments">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Comentários</CardTitle>
              <Dialog open={isCommentDialogOpen} onOpenChange={setIsCommentDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" data-testid="button-add-comment">
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Comentário
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Novo Comentário</DialogTitle>
                  </DialogHeader>
                  <Form {...commentForm}>
                    <form onSubmit={commentForm.handleSubmit((data) => {
                      createCommentMutation.mutate({
                        ...data,
                        patientId: patientId || "",
                        userId: user?.id || "",
                      });
                    })} className="space-y-4">
                      <FormField
                        control={commentForm.control}
                        name="content"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Comentário</FormLabel>
                            <FormControl>
                              <Textarea
                                {...field}
                                placeholder="Escreva o seu comentário..."
                                rows={5}
                                data-testid="input-comment"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsCommentDialogOpen(false)}
                          data-testid="button-cancel-comment"
                        >
                          Cancelar
                        </Button>
                        <Button
                          type="submit"
                          disabled={createCommentMutation.isPending}
                          data-testid="button-submit-comment"
                        >
                          {createCommentMutation.isPending ? "A adicionar..." : "Adicionar"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {comments.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Sem comentários</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {comments
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .map((comment) => (
                      <div
                        key={comment.id}
                        className="p-4 rounded-lg border"
                        data-testid={`comment-${comment.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <User className="w-4 h-4 text-primary" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="font-medium text-sm">Terapeuta</span>
                              <span className="text-xs text-muted-foreground font-mono">
                                {format(new Date(comment.createdAt), "dd MMM yyyy 'às' HH:mm", { locale: pt })}
                              </span>
                            </div>
                            <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!editingAppointment} onOpenChange={(open) => !open && setEditingAppointment(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar Consulta</DialogTitle>
          </DialogHeader>
          <Form {...appointmentForm}>
            <form onSubmit={appointmentForm.handleSubmit((data) => {
              if (editingAppointment) {
                updateAppointmentMutation.mutate({
                  id: editingAppointment.id,
                  data: {
                    ...data,
                    dateTime: typeof data.dateTime === 'string' ? new Date(data.dateTime) : data.dateTime,
                  },
                });
              }
            })} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={appointmentForm.control}
                  name="dateTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data e Hora</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} data-testid="input-appointment-datetime" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={appointmentForm.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Consulta</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-appointment-type">
                            <SelectValue placeholder="Selecione o tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {appointmentTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={appointmentForm.control}
                  name="duration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duração (minutos)</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger data-testid="select-appointment-duration">
                            <SelectValue placeholder="Selecione a duração" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {durations.map((duration) => (
                            <SelectItem key={duration} value={duration.toString()}>
                              {duration} min
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={appointmentForm.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estado</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-appointment-status">
                            <SelectValue placeholder="Selecione o estado" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="scheduled">Agendada</SelectItem>
                          <SelectItem value="completed">Concluída</SelectItem>
                          <SelectItem value="cancelled">Cancelada</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={appointmentForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notas</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Notas sobre a consulta..."
                        rows={4}
                        data-testid="input-appointment-notes"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingAppointment(null)}
                  data-testid="button-cancel-edit-appointment"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={updateAppointmentMutation.isPending}
                  data-testid="button-save-appointment"
                >
                  {updateAppointmentMutation.isPending ? "A guardar..." : "Guardar"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {appointmentFilesDialogId && (
        <AppointmentFilesDialog
          appointmentId={appointmentFilesDialogId}
          onClose={() => setAppointmentFilesDialogId(null)}
          onUploadComplete={handleAppointmentFileUploadComplete}
          getUploadParameters={handleFileUploadParameters}
        />
      )}
    </div>
  );
}

function AppointmentFilesDialog({
  appointmentId,
  onClose,
  onUploadComplete,
  getUploadParameters,
}: {
  appointmentId: string;
  onClose: () => void;
  onUploadComplete: (appointmentId: string, result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => Promise<void>;
  getUploadParameters: () => Promise<{ method: "PUT"; url: string }>;
}) {
  const { data: files = [] } = useQuery<PatientFile[]>({
    queryKey: ["/api/files/appointment", appointmentId],
    enabled: !!appointmentId,
  });

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Ficheiros da Consulta</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <ObjectUploader
              onGetUploadParameters={getUploadParameters}
              onComplete={(result) => onUploadComplete(appointmentId, result)}
            >
              <div className="text-sm text-muted-foreground text-center" data-testid="appointment-file-uploader">
                Arraste ficheiros aqui ou clique para selecionar
              </div>
            </ObjectUploader>
          </div>
          {files.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Ficheiros anexados</h4>
              <div className="space-y-2">
                {files.map((file) => (
                  <div key={file.id} className="flex items-center justify-between p-3 rounded-lg border" data-testid={`appointment-file-${file.id}`}>
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{file.fileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(file.createdAt), "dd MMM yyyy", { locale: pt })}
                        </p>
                      </div>
                    </div>
                    <a href={file.objectPath} download={file.fileName}>
                      <Button variant="outline" size="sm" data-testid={`button-download-file-${file.id}`}>
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
