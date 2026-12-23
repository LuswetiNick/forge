import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { SampleNameForm } from "./sample-name-form";

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl px-5 py-10 sm:px-10 sm:py-16">
      <header className="border-b border-border pb-8">
        <p className="font-mono text-sm tracking-widest text-primary">FORGE / PHASE 0</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-6xl">Web foundation</h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
          Try the keyboard control and check a sample name to see the Forge web workspace in action.
        </p>
      </header>

      <div className="mt-8 grid items-start gap-5 md:grid-cols-2">
        <section aria-labelledby="controls-title" className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <p className="font-mono text-sm text-primary">01 / BASE UI</p>
          <h2 id="controls-title" className="mt-2 text-xl font-semibold">Keyboard control</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Press Tab to reach the button, then Enter or Space to toggle the details.
          </p>
          <Collapsible className="mt-5">
            <CollapsibleTrigger className="group flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-md border border-input px-3 text-left text-sm font-medium hover:border-primary">
              About this smoke test
              <span aria-hidden="true" className="text-lg text-primary group-data-[panel-open]:hidden">+</span>
              <span aria-hidden="true" className="hidden text-lg text-primary group-data-[panel-open]:inline">−</span>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <p className="pt-3 text-sm leading-relaxed text-muted-foreground">
                Next.js serves this page, Tailwind styles it, and Base UI handles this disclosure.
              </p>
            </CollapsibleContent>
          </Collapsible>
        </section>

        <section aria-labelledby="validation-title" className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <p className="font-mono text-sm text-primary">02 / ZOD</p>
          <h2 id="validation-title" className="mt-2 text-xl font-semibold">Sample input</h2>
          <p id="sample-name-hint" className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Use 3 to 32 characters. Spaces at the start and end are ignored.
          </p>
          <SampleNameForm />
        </section>
      </div>

      <footer className="mt-8 border-t border-border pt-5 text-sm text-muted-foreground">
        Local smoke test. Your sample stays in the browser.
      </footer>
    </main>
  );
}
