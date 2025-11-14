import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Users, Clock, Plus, FileText } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { format, isToday, isTomorrow, parseISO } from "date-fns";
import { pt } from "date-fns/locale";
import type { Patient, Appointment } from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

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

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ["/api/patients"],
  });

  const { data: appointments = [] } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
  });

  const todayAppointments = appointments.filter((apt) =>
    isToday(new Date(apt.dateTime))
  );

  const upcomingAppointments = appointments
    .filter((apt) => new Date(apt.dateTime) > new Date())
    .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())
    .slice(0, 5);

  const activePatients = patients.filter((p) => p.status === "active");

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">A carregar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold" data-testid="text-dashboard-title">
            Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Visão geral da sua prática clínica
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/agenda">
            <Button data-testid="button-new-appointment">
              <Plus className="w-4 h-4 mr-2" />
              Nova Consulta
            </Button>
          </Link>
          <Link href="/pacientes">
            <Button variant="outline" data-testid="button-new-patient">
              <Plus className="w-4 h-4 mr-2" />
              Novo Paciente
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card data-testid="card-today-appointments">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Consultas Hoje</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-today-count">
              {todayAppointments.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {todayAppointments.length === 1 ? "consulta agendada" : "consultas agendadas"}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-upcoming-appointments">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Próximas 24h</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-upcoming-count">
              {upcomingAppointments.filter((apt) =>
                new Date(apt.dateTime) < new Date(Date.now() + 24 * 60 * 60 * 1000)
              ).length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              consultas nas próximas 24 horas
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-active-patients">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pacientes Ativos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-patients-count">
              {activePatients.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              total de pacientes ativos
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium">Agenda de Hoje</CardTitle>
          </CardHeader>
          <CardContent>
            {todayAppointments.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Sem consultas agendadas para hoje</p>
                <Link href="/agenda">
                  <Button variant="outline" className="mt-4" data-testid="button-schedule">
                    Agendar Consulta
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {todayAppointments.map((apt) => {
                  const patient = patients.find((p) => p.id === apt.patientId);
                  return (
                    <div
                      key={apt.id}
                      className="flex items-start gap-4 p-4 rounded-lg border hover-elevate"
                      data-testid={`appointment-${apt.id}`}
                    >
                      <div className="flex-shrink-0">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-sm font-medium text-primary">
                            {format(parseISO(apt.dateTime.toString()), "HH:mm")}
                          </span>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{patient?.name || "Paciente"}</p>
                        <p className="text-sm text-muted-foreground">{apt.type}</p>
                        <div className="flex gap-2 mt-2">
                          <Badge variant="secondary" className="text-xs">
                            {apt.duration} min
                          </Badge>
                          <Badge
                            variant={apt.status === "scheduled" ? "default" : "outline"}
                            className="text-xs"
                          >
                            {apt.status === "scheduled" ? "Agendada" : apt.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium">Próximas Consultas</CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Sem consultas agendadas</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingAppointments.map((apt) => {
                  const patient = patients.find((p) => p.id === apt.patientId);
                  const aptDate = new Date(apt.dateTime);
                  return (
                    <div
                      key={apt.id}
                      className="flex items-center justify-between p-3 rounded-md border"
                      data-testid={`upcoming-${apt.id}`}
                    >
                      <div>
                        <p className="font-medium text-sm">{patient?.name || "Paciente"}</p>
                        <p className="text-xs text-muted-foreground">
                          {isToday(aptDate)
                            ? "Hoje"
                            : isTomorrow(aptDate)
                            ? "Amanhã"
                            : format(aptDate, "dd MMM", { locale: pt })}
                          {" às "}
                          {format(aptDate, "HH:mm")}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {apt.type}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
