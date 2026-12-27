"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { PhoneInput, formatPhoneNumber } from "@/components/ui/phone-input";
import { apiClient } from "@/lib/api";
import { lerErro } from "@/lib/erros";
import { Enviar } from "./enviar";
import { Moldura, type Fala } from "./moldura";

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Escreva seu nome, com pelo menos 2 letras."),
    email: z
      .string()
      .email("Escreva o e-mail completo, como nome@exemplo.com."),
    whatsappNumber: z
      .string()
      .min(1, "Escreva o número do seu WhatsApp.")
      .regex(/^\d+$/, "Use só números.")
      .refine((v) => v.startsWith("55"), {
        message: "Comece com 55, o código do Brasil.",
      })
      .refine((v) => v.length === 12 || v.length === 13, {
        message: "Confira o número: são 55, o DDD e mais 8 ou 9 dígitos.",
      }),
    password: z
      .string()
      .min(6, "Use pelo menos 6 caracteres.")
      .refine((v) => v.trim(), "A senha não pode ter só espaços."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas estão diferentes.",
    path: ["confirmPassword"],
  });

type RegisterForm = z.infer<typeof registerSchema>;

/** Avisos da API que falam de um campo, mas chegam sem dizer qual. */
const CAMPO_DO_AVISO: Record<string, [keyof RegisterForm, string]> = {
  "Email já cadastrado": ["email", "Já existe uma conta com este e-mail."],
  "Número do WhatsApp já cadastrado": [
    "whatsappNumber",
    "Este número já está em outra conta.",
  ],
};

const CONVERSA: Fala[] = [
  { de: "voce", fala: "Oi", resumo: true },
  {
    de: "bot",
    fala: "Escolha uma opção: 1 Agendar horário, 2 Ver meus agendamentos, 3 Cancelar agendamento",
  },
  { de: "voce", fala: "1" },
];

export function CriarConta() {
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState("");
  const ocupado = useRef(false);
  const router = useRouter();

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      whatsappNumber: "",
      password: "",
      confirmPassword: "",
    },
  });
  const numero = useWatch({ control: form.control, name: "whatsappNumber" });

  const onSubmit = async (data: RegisterForm) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    setFalha("");
    try {
      await apiClient.register({
        name: data.name,
        email: data.email,
        password: data.password,
        whatsappNumber: data.whatsappNumber,
      });
      router.push("/auth/login?conta=criada");
    } catch (error) {
      const { mensagem, campos } = lerErro(error);
      const aviso = CAMPO_DO_AVISO[mensagem];
      const erros = aviso
        ? [aviso]
        : Object.entries(campos).filter(([campo]) => campo in data);
      erros.forEach(([campo, message], i) =>
        form.setError(
          campo as keyof RegisterForm,
          { message },
          { shouldFocus: i === 0 },
        ),
      );
      if (erros.length === 0) setFalha(mensagem);
      ocupado.current = false;
      setEnviando(false);
    }
  };

  return (
    <Moldura
      conversa={CONVERSA}
      titulo="Criar conta"
      apoio="Depois, é só mandar um oi para o bot."
      recado={
        <p>
          O bot vai reconhecer você por este número:
          <strong data-vazio={!numero}>
            {formatPhoneNumber(numero) || "+55 (DDD) número"}
          </strong>
        </p>
      }
    >
      <Form {...form}>
        <form
          onSubmit={(e) => {
            if (enviando) return e.preventDefault();
            setFalha("");
            form.handleSubmit(onSubmit)(e);
          }}
          className="ficha-acesso"
          noValidate
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Seu nome</FormLabel>
                <FormControl>
                  <Input autoComplete="name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>E-mail</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder="nome@exemplo.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="whatsappNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Número do WhatsApp</FormLabel>
                <FormControl>
                  <PhoneInput
                    autoComplete="tel"
                    placeholder="+55 (11) 99999-9999"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Com 55 e DDD. É dele que você vai falar com o bot.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="ficha-dupla">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Senha</FormLabel>
                  <FormControl>
                    <PasswordInput
                      autoComplete="new-password"
                      placeholder=""
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>Pelo menos 6 caracteres.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Repita a senha</FormLabel>
                  <FormControl>
                    <PasswordInput
                      autoComplete="new-password"
                      placeholder=""
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {falha && (
            <p className="falha" role="alert">
              {falha}
            </p>
          )}
          <Enviar
            enviando={enviando}
            parado="Criar conta"
            andando="Criando sua conta"
          />
          <p className="ficha-troca">
            Já tem conta?{" "}
            <Link href="/auth/login" className="ligacao">
              Entrar
            </Link>
          </p>
        </form>
      </Form>
    </Moldura>
  );
}
