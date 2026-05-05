import { SignUp } from '@clerk/nextjs';
import Link from 'next/link';
import { Logo } from '../../../components/logo';

export default function SignUpPage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <header className="absolute left-6 top-5 sm:left-10">
        <Link href="/" className="flex items-center gap-2 text-fg">
          <Logo size={26} className="text-accent" />
          <span className="text-base font-semibold tracking-tight">
            app-forge
          </span>
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center p-8">
        <SignUp />
      </main>
    </div>
  );
}
