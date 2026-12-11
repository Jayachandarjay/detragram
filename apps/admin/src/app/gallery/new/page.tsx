import { redirect } from "next/navigation";
export default function NewPhotoRedirect() {
  redirect("/compose");
}
