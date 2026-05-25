import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Outfit } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { GradientDots } from "@/components/ui/gradient-dots";
import { LoadingScreen } from "@/components/ui/loading-screen";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SPOTR - ur new gym buddy",
  description: "Your personal AI trainer with real-time pose detection.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className={`${jakarta.variable} ${outfit.variable} font-sans antialiased min-h-screen bg-background text-foreground relative`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <LoadingScreen />
          {/* Decorative background glow with animated gradient dots */}
          <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none">
            <GradientDots 
              dotSize={2} 
              spacing={25} 
              duration={45} 
              colorCycleDuration={15} 
              className="opacity-[0.22]"
            />
            {/* A v slight v slight blur to the bg */}
            <div className="absolute inset-0 backdrop-blur-[1px] bg-background/50" />
            <div className="absolute -top-[40%] -left-[20%] w-[70%] h-[70%] rounded-full bg-primary/5 blur-[120px] dark:bg-primary/15" />
            <div className="absolute top-[60%] -right-[20%] w-[60%] h-[60%] rounded-full bg-primary/3 blur-[100px] dark:bg-primary/8" />
          </div>
          {children}
          <Toaster theme="dark" position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
