import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
export const metadata: Metadata = { title: "Victory Online Store | Shop and Sell Across Nigeria", description: "A Nigerian marketplace for trusted sellers, verified products and convenient pickup or delivery." };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body><header className="topbar"><Link className="brand" href="/"><span className="brandmark">V</span><span>VICTORY <small>ONLINE STORE</small></span></Link><nav><Link href="/">Shop</Link><Link href="/seller">Sell on Victory</Link><Link href="/login">My account</Link><Link className="navbutton" href="/login">Sign in</Link></nav></header>{children}<footer>© {new Date().getFullYear()} Victory Online Store · Shop. Sell. Connect. <span>Built for Nigeria.</span></footer></body></html>;
}