"use client";

import { useState, type SubmitEvent } from "react";
import { sampleNameSchema } from "./sample-name";

export function SampleNameForm() {
  const [name, setName] = useState("");
  const [result, setResult] = useState<ReturnType<typeof sampleNameSchema.safeParse>>();
  const invalid = result?.success === false;

  function checkName(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(sampleNameSchema.safeParse(name));
  }

  return (
    <form onSubmit={checkName} className="mt-5">
      <label htmlFor="sample-name" className="block text-sm font-medium">Sample name</label>
      <div className="mt-2 flex flex-wrap gap-3">
        <input
          id="sample-name"
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.currentTarget.value);
            setResult(undefined);
          }}
          aria-invalid={invalid}
          aria-describedby={invalid ? "sample-name-hint sample-name-result" : "sample-name-hint"}
          className="min-h-11 min-w-0 grow basis-40 rounded-md border border-input bg-background px-3 text-base aria-invalid:border-destructive"
        />
        <button type="submit" className="min-h-11 cursor-pointer rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          Check name
        </button>
      </div>
      <p id="sample-name-result" role="status" className={`mt-3 text-sm ${invalid ? "text-destructive" : "text-muted-foreground"}`}>
        {result?.success && <>Valid sample: <span className="break-all">{result.data}</span></>}
        {invalid && result.error.issues[0]?.message}
      </p>
    </form>
  );
}
