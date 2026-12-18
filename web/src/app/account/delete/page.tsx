import type { Metadata } from "next";
import { DeleteAccount } from "@/components/DeleteAccount";
import { H, LegalPage } from "@/components/LegalPage";

// Also the "account deletion URL" for Google Play: it must explain the steps without the app.
export const metadata: Metadata = {
  title: "Delete your account",
  description: "How to delete your MasalaKit account and what happens to your data.",
  alternates: { canonical: "/account/delete" },
};

export default function DeleteAccountPage() {
  return (
    <LegalPage title="Delete your MasalaKit account">
      <ol className="list-decimal space-y-1 pl-5">
        <li>Log in below with your mobile number (or open the app and go to Account → Delete account).</li>
        <li>Type DELETE and press &quot;Delete my account&quot;.</li>
      </ol>

      <H>What is deleted</H>
      <p>Your login (mobile number), name, saved addresses and student box, straight away.</p>

      <H>What is kept</H>
      <p>
        Past orders (items, amounts, dates, city and PIN code) for 8 years because tax law requires it. They no longer
        carry your name, phone or street. If an order is still on its way or a refund is pending, you can delete your
        account once it is delivered or cancelled.
      </p>

      <div className="mt-8">
        <DeleteAccount />
      </div>
    </LegalPage>
  );
}
