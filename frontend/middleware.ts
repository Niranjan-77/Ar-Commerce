import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
    const token = request.cookies.get('auth_token');
    const { pathname } = request.nextUrl;

    // Define public paths that don't require authentication
    const publicPaths = ['/login', '/register'];

    // Check if the current path is a public path
    const isPublicPath = publicPaths.some(path => pathname.startsWith(path));

    // If the user is not authenticated and trying to access a protected route
    if (!token && !isPublicPath && !pathname.startsWith('/_next') && !pathname.startsWith('/favicon.ico') && !pathname.startsWith('/api')) {
        return NextResponse.redirect(new URL('/login', request.url));
    }

    // If the user is authenticated and trying to access login/register, redirect to home
    if (token && isPublicPath) {
        return NextResponse.redirect(new URL('/', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - api (API routes)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        '/((?!api|_next/static|_next/image|favicon.ico).*)',
    ],
};
