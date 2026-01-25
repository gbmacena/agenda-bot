"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { WhatsAppDemo } from "@/components/landing/whatsapp-demo";
import {
  Calendar,
  MessageCircle,
  Clock,
  Shield,
  Zap,
  Users,
  Menu,
  X,
  Phone,
  Mail,
  MapPin,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
} from "lucide-react";
import { useState } from "react";

export default function Home() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-white/95 backdrop-blur-md dark:bg-gray-900/95 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="p-2 bg-blue-600 rounded-xl group-hover:bg-blue-700 transition-colors">
                <Calendar className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors">
                  AgendaBot
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">
                  Agendamento Inteligente
                </p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-8">
              <a
                href="#features"
                className="text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors font-medium"
              >
                Recursos
              </a>
              <a
                href="#demo"
                className="text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors font-medium"
              >
                Demonstração
              </a>
              <a
                href="#testimonials"
                className="text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors font-medium"
              >
                Resultados
              </a>
              <a
                href="#contact"
                className="text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors font-medium"
              >
                Contato
              </a>
            </nav>

            {/* Desktop Actions */}
            <div className="hidden md:flex items-center gap-3">
              <Link href="/auth/login">
                <Button
                  variant="ghost"
                  className="text-gray-700 hover:text-blue-600 hover:bg-blue-50 dark:text-gray-200 dark:hover:text-blue-400 dark:hover:bg-gray-800 transition-all duration-200"
                >
                  Entrar
                </Button>
              </Link>
              <Link href="/auth/register">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105 px-6 py-2 rounded-full">
                  Começar Gratuitamente
                </Button>
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? (
                <X className="w-6 h-6 text-gray-600 dark:text-gray-300" />
              ) : (
                <Menu className="w-6 h-6 text-gray-600 dark:text-gray-300" />
              )}
            </button>
          </div>

          {/* Mobile Menu */}
          {isMenuOpen && (
            <div className="md:hidden mt-4 pb-4 border-t pt-4">
              <nav className="flex flex-col space-y-4">
                <a
                  href="#features"
                  className="text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors font-medium py-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Recursos
                </a>
                <a
                  href="#demo"
                  className="text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors font-medium py-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Demonstração
                </a>
                <a
                  href="#testimonials"
                  className="text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors font-medium py-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Resultados
                </a>
                <a
                  href="#contact"
                  className="text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 transition-colors font-medium py-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Contato
                </a>
                <div className="flex flex-col gap-3 pt-4 border-t">
                  <Link href="/auth/login" onClick={() => setIsMenuOpen(false)}>
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-gray-700 hover:text-blue-600 hover:bg-blue-50 dark:text-gray-200 dark:hover:text-blue-400 dark:hover:bg-gray-800"
                    >
                      Entrar
                    </Button>
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white hover:scale-105 transition-all rounded-full">
                      Começar Gratuitamente
                    </Button>
                  </Link>
                </div>
              </nav>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section id="demo" className="container mx-auto px-4 py-16">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl font-bold leading-tight">
                Agendamento Inteligente via{" "}
                <span className="text-blue-600">WhatsApp</span>
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300 leading-relaxed">
                Agende consultas, reuniões e serviços instantaneamente via
                WhatsApp. Automatize sua agenda e tenha mais tempo para cuidar
                do que realmente importa: seus clientes e seu negócio.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/auth/register">
                <Button size="lg" className="w-full sm:w-auto">
                  Começar Agora
                </Button>
              </Link>
              <a
                href="https://wa.me/5583991647073"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  Conversar com o Bot
                </Button>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-8 pt-8">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">24/7</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Disponível
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">100%</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Automático
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">0</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Stress
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            <WhatsAppDemo />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="relative bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 py-24 overflow-hidden"
      >
        {/* Background Elements */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-200/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-200/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-r from-blue-100/10 to-purple-100/10 rounded-full blur-3xl"></div>

        <div className="container mx-auto px-4 relative z-10">
          {/* Section Header */}
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 bg-blue-100 dark:bg-blue-900/30 px-4 py-2 rounded-full mb-6">
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                Por que escolher o AgendaBot?
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-gray-900 via-blue-800 to-gray-900 dark:from-white dark:via-blue-200 dark:to-white bg-clip-text text-transparent">
              Tecnologia avançada para
              <br />
              <span className="text-blue-600">revolucionar seu negócio</span>
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed">
              Simplifique processos, encante clientes e aumente sua
              produtividade com nossa solução completa de agendamento
              automatizado via WhatsApp.
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:-translate-y-2 hover:scale-105">
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <MessageCircle className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors">
                  WhatsApp Nativo
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300 text-base leading-relaxed">
                  Funciona diretamente no WhatsApp, sem necessidade de apps
                  extras ou integrações complexas.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:-translate-y-2 hover:scale-105">
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <Clock className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-green-600 transition-colors">
                  Agendamento Instantâneo
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300 text-base leading-relaxed">
                  Agende consultas e serviços em segundos via WhatsApp.
                  Disponível 24/7 para seu negócio.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:-translate-y-2 hover:scale-105">
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <Shield className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-purple-600 transition-colors">
                  Seguro e Confiável
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300 text-base leading-relaxed">
                  Dados protegidos com criptografia e sistema sempre disponível
                  com 99.9% de uptime garantido.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:-translate-y-2 hover:scale-105">
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <Users className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 transition-colors">
                  Gestão Completa
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300 text-base leading-relaxed">
                  Painel administrativo completo para controlar tudo facilmente
                  e gerenciar seus agendamentos.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section
        id="testimonials"
        className="relative bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 py-24 overflow-hidden"
      >
        {/* Background Elements */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-200/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-green-200/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-purple-100/10 to-pink-100/10 rounded-full blur-3xl"></div>

        <div className="container mx-auto px-4 relative z-10">
          {/* Section Header */}
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 bg-green-100 dark:bg-green-900/30 px-4 py-2 rounded-full mb-6">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-green-700 dark:text-green-300">
                O que nossos clientes dizem
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-gray-900 via-green-800 to-gray-900 dark:from-white dark:via-green-200 dark:to-white bg-clip-text text-transparent">
              Histórias de sucesso que
              <br />
              <span className="text-green-600">inspiram transformação</span>
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed">
              Veja como o AgendaBot revolucionou o dia a dia de profissionais
              como você, eliminando dores de cabeça e multiplicando resultados.
            </p>
          </div>

          {/* Testimonials Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
            {/* Testimonial 1 - Clínicas */}
            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:-translate-y-2 hover:scale-105 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-bl-3xl"></div>
              <div className="absolute top-4 right-4 text-white text-2xl">
                🏥
              </div>
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <span className="text-2xl font-bold text-white">D</span>
                </div>
                <div className="flex items-center justify-center mb-2">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-yellow-400 text-lg">
                      ⭐
                    </span>
                  ))}
                </div>
                <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                  Dr. Roberto Silva
                </CardTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                  Dentista • Clínica Sorriso Perfeito
                </p>
              </CardHeader>
              <CardContent className="text-center">
                <blockquote className="text-gray-700 dark:text-gray-300 italic leading-relaxed mb-4">
                  &ldquo;Antes perdia horas por dia gerenciando consultas
                  manualmente no papel ou planilhas. Agora o AgendaBot me
                  permite agendar tudo instantaneamente via WhatsApp! Melhorei
                  minha produtividade em 200% e meus pacientes adoram a
                  praticidade dos lembretes automáticos.&rdquo;
                </blockquote>
                <div className="flex items-center justify-center gap-4 text-sm text-green-600 font-semibold">
                  <span>📈 +200% produtividade</span>
                  <span>⚡ Agendamento instantâneo</span>
                </div>
              </CardContent>
            </Card>

            {/* Testimonial 2 - Salões */}
            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:-translate-y-2 hover:scale-105 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-pink-500 to-pink-600 rounded-bl-3xl"></div>
              <div className="absolute top-4 right-4 text-white text-2xl">
                💇‍♀️
              </div>
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-pink-500 to-pink-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <span className="text-2xl font-bold text-white">M</span>
                </div>
                <div className="flex items-center justify-center mb-2">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-yellow-400 text-lg">
                      ⭐
                    </span>
                  ))}
                </div>
                <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                  Mariana Costa
                </CardTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                  Cabeleireira • Studio Beleza Total
                </p>
              </CardHeader>
              <CardContent className="text-center">
                <blockquote className="text-gray-700 dark:text-gray-300 italic leading-relaxed mb-4">
                  &ldquo;Chega de cadernos rabiscados e agendamentos duplicados!
                  Agora eu marco todos os cortes e tratamentos instantaneamente
                  via WhatsApp. Meus clientes adoram os lembretes automáticos, e
                  eu posso focar no que realmente importa: fazer belos
                  cortes!&rdquo;
                </blockquote>
                <div className="flex items-center justify-center gap-4 text-sm text-pink-600 font-semibold">
                  <span>📅 Agenda organizada</span>
                  <span>✂️ Mais foco no trabalho</span>
                </div>
              </CardContent>
            </Card>

            {/* Testimonial 3 - Academias */}
            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:-translate-y-2 hover:scale-105 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-bl-3xl"></div>
              <div className="absolute top-4 right-4 text-white text-2xl">
                🏋️‍♂️
              </div>
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <span className="text-2xl font-bold text-white">F</span>
                </div>
                <div className="flex items-center justify-center mb-2">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-yellow-400 text-lg">
                      ⭐
                    </span>
                  ))}
                </div>
                <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                  Fernando Oliveira
                </CardTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                  Personal Trainer • FitLife Academy
                </p>
              </CardHeader>
              <CardContent className="text-center">
                <blockquote className="text-gray-700 dark:text-gray-300 italic leading-relaxed mb-4">
                  &ldquo;Antes levava minutos para marcar cada treino
                  individualmente. Agora eu marco treinos para meus alunos
                  instantaneamente via WhatsApp! Eliminei faltas por
                  esquecimento com lembretes automáticos e aumentei minha
                  receita mensal em 40%. O sistema é simplesmente
                  incrível!&rdquo;
                </blockquote>
                <div className="flex items-center justify-center gap-4 text-sm text-green-600 font-semibold">
                  <span>💰 +40% receita</span>
                  <span>⚡ Agendamento em segundos</span>
                </div>
              </CardContent>
            </Card>

            {/* Testimonial 4 - Consultórios */}
            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:-translate-y-2 hover:scale-105 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-bl-3xl"></div>
              <div className="absolute top-4 right-4 text-white text-2xl">
                🩺
              </div>
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <span className="text-2xl font-bold text-white">A</span>
                </div>
                <div className="flex items-center justify-center mb-2">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-yellow-400 text-lg">
                      ⭐
                    </span>
                  ))}
                </div>
                <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                  Dra. Ana Paula
                </CardTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                  Médica • Consultório Vida Saudável
                </p>
              </CardHeader>
              <CardContent className="text-center">
                <blockquote className="text-gray-700 dark:text-gray-300 italic leading-relaxed mb-4">
                  &ldquo;Antes tinha que gerenciar minha agenda manualmente o
                  dia todo. Agora eu agendo consultas muito mais rápido via
                  WhatsApp, 24h por dia! Ganhei tempo para cuidar melhor de cada
                  paciente e minha satisfação profissional aumentou
                  muito.&rdquo;
                </blockquote>
                <div className="flex items-center justify-center gap-4 text-sm text-purple-600 font-semibold">
                  <span>⏰ +6h/dia livre</span>
                  <span>❤️ Melhor atendimento</span>
                </div>
              </CardContent>
            </Card>

            {/* Testimonial 5 - Escritórios */}
            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:-translate-y-2 hover:scale-105 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-bl-3xl"></div>
              <div className="absolute top-4 right-4 text-white text-2xl">
                💼
              </div>
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <span className="text-2xl font-bold text-white">C</span>
                </div>
                <div className="flex items-center justify-center mb-2">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-yellow-400 text-lg">
                      ⭐
                    </span>
                  ))}
                </div>
                <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                  Carlos Mendes
                </CardTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                  Advogado • Escritório Mendes & Associados
                </p>
              </CardHeader>
              <CardContent className="text-center">
                <blockquote className="text-gray-700 dark:text-gray-300 italic leading-relaxed mb-4">
                  &ldquo;Antes tinha conflitos constantes na minha agenda por
                  marcações manuais. Agora eu agendo reuniões instantaneamente
                  via WhatsApp! Eliminei conflitos de agenda completamente e
                  melhorei minha pontualidade. O sistema se paga sozinho com o
                  tempo economizado!&rdquo;
                </blockquote>
                <div className="flex items-center justify-center gap-4 text-sm text-indigo-600 font-semibold">
                  <span>📊 Zero conflitos de agenda</span>
                  <span>⚡ Agendamento instantâneo</span>
                </div>
              </CardContent>
            </Card>

            {/* Testimonial 6 - Restaurantes */}
            <Card className="group border-0 shadow-lg hover:shadow-2xl transition-all duration-500 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:-translate-y-2 hover:scale-105 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-orange-500 to-orange-600 rounded-bl-3xl"></div>
              <div className="absolute top-4 right-4 text-white text-2xl">
                🍽️
              </div>
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <span className="text-2xl font-bold text-white">L</span>
                </div>
                <div className="flex items-center justify-center mb-2">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-yellow-400 text-lg">
                      ⭐
                    </span>
                  ))}
                </div>
                <CardTitle className="text-lg font-bold text-gray-900 dark:text-white">
                  Laura Santos
                </CardTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                  Restaurante • La Bella Italia
                </p>
              </CardHeader>
              <CardContent className="text-center">
                <blockquote className="text-gray-700 dark:text-gray-300 italic leading-relaxed mb-4">
                  &ldquo;Antes levava tempo para confirmar cada reserva
                  manualmente. Agora eu faço reservas muito mais rápido via
                  WhatsApp! Meus clientes adoram a confirmação instantânea e
                  lembretes automáticos. Nunca mais perdemos reservas por
                  esquecimento de confirmação.&rdquo;
                </blockquote>
                <div className="flex items-center justify-center gap-4 text-sm text-orange-600 font-semibold">
                  <span>⚡ Reservas instantâneas</span>
                  <span>✅ Zero no-shows</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* CTA After Testimonials */}
          <div className="text-center">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 md:p-12 shadow-2xl">
              <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
                Pronto para ter resultados como esses?
              </h3>
              <p className="text-white/90 text-lg mb-8 max-w-2xl mx-auto">
                Junte-se a centenas de profissionais que já transformaram seus
                negócios com o AgendaBot. Comece gratuitamente hoje mesmo!
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/auth/register">
                  <Button
                    size="lg"
                    className="bg-white text-blue-600 hover:bg-gray-100 hover:scale-105 transition-all duration-300 shadow-xl px-8 py-4 text-lg font-semibold rounded-full"
                  >
                    🚀 Começar Gratuitamente
                  </Button>
                </Link>
                <Link href="#demo">
                  <Button
                    size="lg"
                    className="bg-white text-blue-600 hover:bg-gray-100 hover:scale-105 transition-all duration-300 shadow-xl px-8 py-4 text-lg font-semibold rounded-full"
                  >
                    📱 Ver Como Funciona
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="bg-gray-900 text-white">
        <div className="container mx-auto px-4 py-16">
          <div className="grid md:grid-cols-4 gap-8">
            {/* Company Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-600 rounded-xl">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">AgendaBot</h3>
                  <p className="text-sm text-gray-400">
                    Agendamento Inteligente
                  </p>
                </div>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed">
                Revolucione seus agendamentos com automação via WhatsApp.
                Simples, rápido e eficiente para seu negócio.
              </p>
              <div className="flex space-x-4">
                <a
                  href="#"
                  className="text-gray-400 hover:text-blue-400 transition-colors"
                >
                  <Facebook className="w-5 h-5" />
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-blue-400 transition-colors"
                >
                  <Twitter className="w-5 h-5" />
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-blue-400 transition-colors"
                >
                  <Instagram className="w-5 h-5" />
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-blue-400 transition-colors"
                >
                  <Linkedin className="w-5 h-5" />
                </a>
              </div>
            </div>

            {/* Product */}
            <div className="space-y-4">
              <h4 className="text-lg font-semibold">Produto</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a
                    href="#features"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    Recursos
                  </a>
                </li>
                <li>
                  <a
                    href="#demo"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    Demonstração
                  </a>
                </li>
                <li>
                  <a
                    href="#testimonials"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    Resultados
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    Integrações
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    API
                  </a>
                </li>
              </ul>
            </div>

            {/* Support */}
            <div className="space-y-4">
              <h4 className="text-lg font-semibold">Suporte</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    Central de Ajuda
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    Documentação
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    Status do Sistema
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    Fale Conosco
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    Reportar Bug
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div className="space-y-4">
              <h4 className="text-lg font-semibold">Contato</h4>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3 text-gray-400">
                  <Mail className="w-4 h-4 flex-shrink-0" />
                  <span>contato@agendabot.com</span>
                </div>
                <div className="flex items-center gap-3 text-gray-400">
                  <Phone className="w-4 h-4 flex-shrink-0" />
                  <span>+55 (11) 9999-9999</span>
                </div>
                <div className="flex items-center gap-3 text-gray-400">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span>João Pessoa, PB - Brasil</span>
                </div>
              </div>
              <div className="pt-4"></div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-gray-800 mt-12 pt-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <p className="text-gray-400 text-sm">
                © 2026 AgendaBot. Todos os direitos reservados.
              </p>
              <div className="flex flex-wrap gap-6 text-sm">
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Termos de Uso
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Política de Privacidade
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Cookies
                </a>
                <a
                  href="#"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Segurança
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
