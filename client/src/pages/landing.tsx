import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Users, FileText, Shield } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Fisioterapia</h1>
            <p className="text-sm text-muted-foreground">Sistema de Gestão</p>
          </div>
          <a href="/api/login">
            <Button data-testid="button-login">Entrar</Button>
          </a>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-6 py-12">
        <div className="max-w-4xl mx-auto text-center mb-16">
          <h2 className="text-4xl font-semibold mb-4">
            Gerir o seu consultório de forma profissional
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Sistema completo para gestão de clientes, agendamento de consultas e armazenamento seguro de ficheiros clínicos.
          </p>
          <a href="/api/login">
            <Button size="lg" data-testid="button-get-started">
              Começar Agora
            </Button>
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          <Card>
            <CardHeader className="pb-4">
              <Users className="w-8 h-8 mb-2 text-primary" />
              <CardTitle className="text-lg">Gestão de Clientes</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Fichas completas com histórico de consultas e informações clínicas
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <Calendar className="w-8 h-8 mb-2 text-primary" />
              <CardTitle className="text-lg">Agendamento</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Calendário visual para gerir consultas e horários de forma eficiente
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <FileText className="w-8 h-8 mb-2 text-primary" />
              <CardTitle className="text-lg">Ficheiros</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Armazenamento seguro de exames, documentos e imagens dos clientes
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <Shield className="w-8 h-8 mb-2 text-primary" />
              <CardTitle className="text-lg">Segurança</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Autenticação segura e proteção de dados dos seus pacientes
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-6 text-center text-sm text-muted-foreground">
          © 2024 Sistema de Gestão de Fisioterapia. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}
