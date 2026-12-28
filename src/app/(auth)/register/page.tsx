import type { Metadata } from "next";
import { AuthPageContent, type AuthSearchParams } from "../auth-page-content";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage({ searchParams }: { searchParams: AuthSearchParams }) {
  return <AuthPageContent mode="register" searchParams={searchParams} />;
}
