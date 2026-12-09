"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { completeSignup } from "@/app/actions/auth";
import { Field } from "@/components/field";
import { Check, DateInput, ImageInput } from "@/components/controls";

function isMinor(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const b = new Date(`${date}T12:00:00`);
  const t = new Date();
  let age = t.getFullYear() - b.getFullYear();
  if (
    t.getMonth() < b.getMonth() ||
    (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())
  )
    age--;
  return age >= 0 && age < 18;
}

export function SignupForm({ suggestedName }: { suggestedName: string }) {
  const [state, action, pending] = useActionState(completeSignup, undefined);
  const v = state?.values;
  const e = state?.errors;
  const [birth, setBirth] = useState(v?.birthDate ?? "");
  const minor = isMinor(birth || v?.birthDate || "");

  return (
    <form action={action} className="space-y-4" noValidate>
      <Field
        label="Apelido"
        name="nickname"
        autoComplete="nickname"
        maxLength={20}
        defaultValue={v?.nickname}
        errors={e?.nickname}
        hint="É o que aparece no ranking."
        required
      />
      <Field
        label="Nome completo (opcional)"
        name="fullName"
        autoComplete="name"
        defaultValue={v?.fullName ?? suggestedName}
        hint="Nunca aparece em público."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="CPF"
          name="cpf"
          mask="cpf"
          defaultValue={v?.cpf}
          errors={e?.cpf}
          required
        />
        <Field
          label="Celular"
          name="phone"
          mask="phone"
          defaultValue={v?.phone}
          errors={e?.phone}
          required
        />
      </div>
      <div>
        <label htmlFor="birthDate" className="mb-1.5 block text-sm font-bold">
          Data de nascimento
        </label>
        <DateInput
          id="birthDate"
          name="birthDate"
          defaultValue={v?.birthDate}
          notAfterToday
          onChange={setBirth}
          invalid={!!e?.birthDate}
          describedBy={e?.birthDate ? "birthDate-error" : undefined}
          required
        />
        {e?.birthDate && (
          <p id="birthDate-error" className="mt-1 text-sm font-bold text-wine">
            {e.birthDate[0]}
          </p>
        )}
      </div>

      {minor && (
        <fieldset className="space-y-3 rounded-2xl bg-mustard/15 p-4">
          <legend className="sr-only">Autorização do responsável</legend>
          <p className="text-sm font-bold">
            Menor de 18 anos: um responsável precisa autorizar.
          </p>
          <Field
            label="Nome do responsável"
            name="guardianName"
            defaultValue={v?.guardianName}
            errors={e?.guardianName}
            required
          />
          <Check
            name="guardianConsent"
            className="bg-white/70"
            label="Sou o responsável e autorizo a participação no Clube da Lucha."
            defaultChecked={v?.guardianConsent === "on"}
          />
          {e?.guardianConsent && (
            <p className="text-sm font-bold text-wine">
              {e.guardianConsent[0]}
            </p>
          )}
        </fieldset>
      )}
      {!minor && <input type="hidden" name="guardianName" value="" />}

      <div>
        <label htmlFor="photo" className="mb-1.5 block text-sm font-bold">
          Foto de perfil (opcional)
        </label>
        <ImageInput id="photo" name="photo" round />
        {e?.photo ? (
          <p className="mt-1 text-sm font-bold text-wine">{e.photo[0]}</p>
        ) : (
          <p className="mt-1 text-sm text-muted">
            Aparece no ranking. JPG, PNG ou WEBP até 2 MB.
          </p>
        )}
      </div>

      <div className="space-y-2.5 text-sm">
        <p className="text-muted">
          Usamos seus dados para identificar sua conta, validar suas peças e
          lançar pontos no caixa. No ranking aparecem só seu apelido, foto e
          insígnias. Você pode sair do ranking ou excluir a conta quando quiser.
        </p>
        <Check
          name="terms"
          defaultChecked={v?.terms === "on"}
          label={
            <span className="font-medium">
              Li e aceito o{" "}
              <Link
                href="/regulamento"
                target="_blank"
                className="font-bold text-wine underline"
              >
                regulamento e a política de privacidade
              </Link>
              .
            </span>
          }
        />
        {e?.terms && <p className="font-bold text-wine">{e.terms[0]}</p>}
        <Check
          name="marketing"
          defaultChecked={v?.marketing === "on"}
          label={
            <span className="font-medium">
              Quero receber novidades e promoções da Nachoman por e-mail
              (opcional).
            </span>
          }
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="btn btn-wine w-full text-lg"
      >
        {pending ? "Criando sua conta…" : "Entrar no clube"}
      </button>
    </form>
  );
}
