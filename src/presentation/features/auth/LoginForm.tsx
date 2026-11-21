"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLogin } from "@/application/auth/hooks";
import { loginSchema, type LoginForm as LoginValues } from "@/application/auth/schemas";
import { ApiError } from "@/infrastructure/api/client";
import { Button } from "@/presentation/components/ui/Button";
import { Field, fieldAria, Input } from "@/presentation/components/ui/Field";
import { GoogleButton, OrDivider } from "./GoogleButton";
import styles from "./AuthForm.module.css";

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const login = useLogin();
  const { register, handleSubmit, formState: { errors } } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: true },
  });

  // On success the (auth) layout sees the new session and redirects.
  const onSubmit = handleSubmit((values) => login.mutate(values));
  const serverError =
    login.error instanceof ApiError && login.error.status === 401
      ? "That email and password don't match. Try again."
      : login.error?.message;

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-label="Log in form">
      <div className={styles.head}>
        <h2 className={styles.title}>Log in</h2>
        <p className={styles.lead}>Pick up where you left off.</p>
      </div>

      {serverError && <div role="alert" className={styles.alert}>{serverError}</div>}

      <Field id="email" label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" placeholder="you@example.com" className={styles.input}
          {...fieldAria("email", errors.email?.message)} {...register("email")} />
      </Field>

      <Field id="password" label="Password" error={errors.password?.message}>
        <div className={styles.pwWrap}>
          <Input type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Your password"
            className={styles.input} {...fieldAria("password", errors.password?.message)} {...register("password")} />
          <button type="button" className={styles.pwToggle} onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? "Hide password" : "Show password"}>
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </Field>

      <label className={styles.check}>
        <input type="checkbox" {...register("remember")} />
        Keep me logged in for 30 days
      </label>

      <Button type="submit" block className={styles.submit} disabled={login.isPending}>
        {login.isPending ? "Opening the burrow…" : "Log in"}
      </Button>

      <OrDivider />
      <GoogleButton />

      <p className={styles.switch}>
        New here? <Link href="/register">Dig your first burrow</Link>
      </p>
    </form>
  );
}
