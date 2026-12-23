import { headers } from "next/headers";
import { resolveTenantBranding } from "../utils/tenant";
import { Navbar } from "../components/Navbar";
import { Footer } from "../components/Footer";
import { AiAssistant } from "../components/AiAssistant";
import "./globals.css";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headersList = await headers();
  const host = headersList.get("host");
  const branding = await resolveTenantBranding(host);

  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <title>{branding.name}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
        <style dangerouslySetInnerHTML={{ __html: `
          :root {
            --color-primary: ${branding.primaryColor};
            --color-secondary: ${branding.secondaryColor};
          }
        `}} />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <Navbar clinicName={branding.name} />
        <main className="flex-grow flex flex-col">{children}</main>
        <Footer 
          clinicName={branding.name}
          phone={branding.phone}
          email={branding.email}
          address={branding.address}
          hours={branding.hours}
        />
        <AiAssistant />
      </body>
    </html>
  );
}
