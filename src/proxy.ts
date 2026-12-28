import { auth } from "@/lib/auth/server";

// Signed-out visitors to any page are sent to /login.
export default auth.middleware({
  loginUrl: "/login",
  publicRoutes: ["/login", "/register"],
});

// API routes are left out so they answer 401 instead of redirecting.
// Each one checks the session itself with requireUser().
export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico).*)"],
};
