import { redirect } from "next/navigation"

// Phone numbers management has moved to /dashboard/phone
// This page permanently redirects to the new location
export default function ContactsPage() {
  redirect("/dashboard/phone")
}
