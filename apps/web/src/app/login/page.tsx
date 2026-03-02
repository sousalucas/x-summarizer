import { Suspense } from "react";
import { LoginForm } from "./login-form";
import { Skeleton } from "@/components/ui/skeleton";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-sm flex-col items-center px-4 py-20">
          <Skeleton className="h-96 w-full rounded-lg" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
