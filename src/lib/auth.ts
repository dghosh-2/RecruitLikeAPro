import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { supabaseAdmin } from './supabase';

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: 'openid email profile https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.file',
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiresAt = account.expires_at;
      }
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string;
      session.refreshToken = token.refreshToken as string;
      return session;
    },
    async signIn({ user, account }) {
      if (!user.email || !account) return false;

      try {
        const { data: existingUser } = await supabaseAdmin
          .from('users')
          .select('id')
          .eq('email', user.email)
          .single();

        if (existingUser) {
          await supabaseAdmin
            .from('users')
            .update({
              google_access_token: account.access_token,
              google_refresh_token: account.refresh_token,
              google_token_expiry: account.expires_at
                ? new Date(account.expires_at * 1000).toISOString()
                : null,
              updated_at: new Date().toISOString(),
            })
            .eq('id', existingUser.id);
        } else {
          await supabaseAdmin.from('users').insert({
            email: user.email,
            name: user.name,
            google_access_token: account.access_token,
            google_refresh_token: account.refresh_token,
            google_token_expiry: account.expires_at
              ? new Date(account.expires_at * 1000).toISOString()
              : null,
          });
        }

        return true;
      } catch (error) {
        console.error('Error during sign in:', error);
        return true;
      }
    },
  },
  pages: {
    signIn: '/',
  },
});

declare module 'next-auth' {
  interface Session {
    accessToken?: string;
    refreshToken?: string;
  }
}
