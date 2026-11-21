"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { useRegister } from "@/application/auth/hooks";
import { registerSchema, type RegisterForm as RegisterValues } from "@/application/auth/schemas";
import { ApiError } from "@/infrastructure/api/client";
import { Button } from "@/presentation/components/ui/Button";
import { Field, fieldAria, Input } from "@/presentation/components/ui/Field";
import { cx } from "@/presentation/lib/cx";
import { GoogleButton, OrDivider } from "./GoogleButton";
import styles from "./AuthForm.module.css";

const FIELDS = ["name", "username", "email", "password"] as const;

export function RegisterForm() {
  const signUp = useRegister();
  const { register, handleSubmit, setError, formState: { errors } } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", username: "", email: "", password: "", confirm: "", agree: false },
  });

  const onSubmit = handleSubmit(({ name, username, email, password }) =>
    signUp.mutate({ name, username, email, password }, {
      onError: (error) => {
        // 409 "email taken" / "username taken" goes under the matching field.
        const field = error instanceof ApiError ? FIELDS.find((f) => f === error.field) : undefined;
        if (field) setError(field, { message: error.message }, { shouldFocus: true });
      },
    }),
  );
  const error = signUp.error;
  const fieldError = error instanceof ApiError && FIELDS.some((f) => f === error.field);
  const serverError = error && !fieldError ? error.message : null;

  return (
    <form className={cx(styles.form, styles.wide)} onSubmit={onSubmit} noValidate aria-label="Create account form">
      <div className={styles.head}>
        <h2 className={styles.title}>Create your account</h2>
        <p className={styles.lead}>It takes a minute. Wumbo will wait.</p>
      </div>

      {serverError && <div role="alert" className={styles.alert}>{serverError}</div>}

      <div className={styles.row2}>
        <Field id="name" label="Full name" error={errors.name?.message}>
          <Input autoComplete="name" placeholder="Rafi Pratama" className={styles.input}
            {...fieldAria("name", errors.name?.message)} {...register("name")} />
        </Field>
        <Field id="username" label="Username" error={errors.username?.message}>
          <Input autoComplete="username" placeholder="rafi" className={styles.input}
            {...fieldAria("username", errors.username?.message)} {...register("username")} />
        </Field>
      </div>

      <Field id="remail" label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" placeholder="you@example.com" className={styles.input}
          {...fieldAria("remail", errors.email?.message)} {...register("email")} />
      </Field>

      <Field id="rpw" label="Password" error={errors.password?.message}>
        <Input type="password" autoComplete="new-password" placeholder="At least 8 characters" className={styles.input}
          {...fieldAria("rpw", errors.password?.message)} {...register("password")} />
      </Field>

      <Field id="rpw2" label="Confirm password" error={errors.confirm?.message}>
        <Input type="password" autoComplete="new-password" placeholder="Type it again" className={styles.input}
          {...fieldAria("rpw2", errors.confirm?.message)} {...register("confirm")} />
      </Field>

      <label className={styles.check}>
        <input type="checkbox" aria-invalid={errors.agree ? true : undefined} {...register("agree")} />
        <span>I agree to the terms and privacy policy.</span>
      </label>
      {errors.agree && <span className={styles.error} role="alert">{errors.agree.message}</span>}

      <Button type="submit" block className={styles.submit} disabled={signUp.isPending}>
        {signUp.isPending ? "Digging…" : "Create account"}
      </Button>

      <OrDivider />
      <GoogleButton />

      <p className={styles.switch}>
        Already have a burrow? <Link href="/login">Log in</Link>
      </p>
    </form>
  );
}
