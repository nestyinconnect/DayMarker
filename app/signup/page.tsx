import type { Metadata } from "next"

import { SignupForm } from "@/app/signup/signup-form"

export const metadata: Metadata = {
  title: "Request access — daymark",
  robots: { index: false, follow: false },
}

export default function SignupPage() {
  return <SignupForm />
}
