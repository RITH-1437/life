import type { Metadata } from "next";
import { AuthPageContent, type AuthSearchParams } from "../auth-page-content";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: { searchParams: AuthSearchParams }) {
  return <AuthPageContent mode="login" searchParams={searchParams} />;
}
