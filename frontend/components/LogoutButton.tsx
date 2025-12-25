'use client';

import { useRouter, usePathname } from 'next/navigation';

export default function LogoutButton() {
    const router = useRouter();
    const pathname = usePathname();

    // Don't show logout button on auth pages
    if (pathname === '/login' || pathname === '/register') {
        return null;
    }

    const handleLogout = () => {
        // Clear the auth cookie
        document.cookie = "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT";
        router.push('/login');
        router.refresh();
    };

    return (
        <button
            onClick={handleLogout}
            className="text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors"
        >
            Sign Out
        </button>
    );
}
