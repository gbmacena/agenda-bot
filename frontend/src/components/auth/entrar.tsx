"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useAuth } from "@/lib/auth";
import { apiClient } from "@/lib/api";
import { lerErro } from "@/lib/erros";
import { Enviar } from "./enviar";

const loginSchema = z.object({
  email: z.string().email("Escreva o e-mail completo, como nome@exemplo.com."),
  password: z.string().min(6, "A senha tem pelo menos 6 caracteres."),
});

type LoginForm = z.infer<typeof loginSchema>;

/** Recado de quem chegou aqui vindo de outra tela. */
function Chegada() {
  const params = useSearchParams();
  const recado =
    params.get("sessao") === "vencida"
      ? "Sua sessão venceu. Entre de novo para ver a agenda."
      : params.get("conta") === "criada"
        ? "Conta criada. Entre com o e-mail e a senha que você cadastrou."
        : null;
  return recado ? (
    <p className="aviso" role="status">
      {recado}
    </p>
  ) : null;
}

export function Entrar() {
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState("");
  const [tentou, setTentou] = useState(false);
  const ocupado = useRef(false);
  const { login } = useAuth();
  const router = useRouter();

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: LoginForm) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    setFalha("");
    try {
      const { data: sessao } = await apiClient.login(data);
      if (!sessao) throw new Error("Resposta sem sessão");
      login(sessao.access_token, sessao.user);
      // Segue ocupado até o painel abrir
      router.push("/dashboard");
    } catch (error) {
      const { status, mensagem } = lerErro(error);
      setFalha(
        status === 401 ? "E-mail ou senha não conferem." : mensagem,
      );
      ocupado.current = false;
      setEnviando(false);
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={(e) => {
          if (enviando) return e.preventDefault();
          // Um recado por vez: a nova tentativa apaga o anterior
          setTentou(true);
          setFalha("");
          form.handleSubmit(onSubmit)(e);
        }}
        className="ficha-acesso"
        noValidate
      >
        {!tentou && (
          <Suspense>
            <Chegada />
          </Suspense>
        )}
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
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Senha</FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete="current-password"
                  placeholder=""
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {falha && (
          <p className="falha" role="alert">
            {falha}
          </p>
        )}
        <Enviar enviando={enviando} parado="Entrar" andando="Entrando" />
        <p className="ficha-troca">
          Ainda não tem conta?{" "}
          <Link href="/auth/register" className="ligacao">
            Criar conta
          </Link>
        </p>
      </form>
    </Form>
  );
}
