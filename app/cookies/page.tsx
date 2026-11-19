import React from 'react';
import LegalPage from '@/components/legal/LegalPage';
import { legalConfig } from '@/lib/legal/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cookie Policy | upQue',
  description: 'Cookie Policy for upQue.',
  alternates: {
    canonical: 'https://upque.app/cookies',
  },
  openGraph: {
    title: 'Cookie Policy | upQue',
    url: 'https://upque.app/cookies',
  }
};

const SECTIONS = [
  { id: '1', title: '1. Introduction' },
  { id: '2', title: '2. What are Cookies?' },
  { id: '3', title: '3. Essential Cookies Only' },
  { id: '4', title: '4. Why We Don\'t Use a Consent Banner' },
  { id: '5', title: '5. Itemized List of Cookies' },
  { id: '6', title: '6. Third-Party Cookies' },
  { id: '7', title: '7. Managing Cookies' },
  { id: '8', title: '8. Updates to this Policy' },
  { id: '9', title: '9. Contact Us' },
];

export default function CookiePolicy() {
  return (
    <LegalPage title="Cookie Policy" lastUpdated={legalConfig.effectiveDate} sections={SECTIONS}>
      <section id="1">
        <h2>1. Introduction</h2>
        <p>
          This Cookie Policy explains how {legalConfig.entityName} ("we," "us," or "our") uses cookies and similar technologies when you visit our website (upque.app) and use our Services.
        </p>
      </section>

      <section id="2">
        <h2>2. What are Cookies?</h2>
        <p>
          Cookies are small text files placed on your device to store data that can be recalled by a web server in the domain that placed the cookie. They are widely used to make websites work, or work more efficiently, as well as to provide reporting information.
        </p>
      </section>

      <section id="3">
        <h2>3. Essential Cookies Only</h2>
        <p>
          At this time, we operate using <strong>essential cookies only</strong>. Essential cookies are strictly necessary to provide you with services available through our application and to use some of its features, such as accessing secure areas that require authentication.
        </p>
      </section>

      <section id="4">
        <h2>4. Why We Don't Use a Consent Banner</h2>
        <p>
          Because we deploy strictly essential cookies required for authentication and security (and do not deploy tracking, advertising, or non-essential analytics cookies), we are not required to display a cookie consent banner under current privacy laws, including the California Invasion of Privacy Act (CIPA). This is the safest position for both our users and our platform.
        </p>
      </section>

      <section id="5">
        <h2>5. Itemized List of Cookies</h2>
        <p>We use the following essential cookies:</p>
        <div className="overflow-x-auto my-6">
          <table className="min-w-full divide-y divide-gray-200 border">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-semibold">Cookie Name</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Purpose</th>
                <th className="px-4 py-2 text-left text-sm font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="px-4 py-2 text-sm font-mono">sb-[project-ref]-auth-token</td>
                <td className="px-4 py-2 text-sm">Supabase Authentication token for maintaining user sessions securely.</td>
                <td className="px-4 py-2 text-sm">Session / 1 Year</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted-foreground mt-2">
          <em>Note: The specific name of the authentication cookie incorporates our secure project reference.</em>
        </p>
      </section>

      <section id="6">
        <h2>6. Third-Party Cookies</h2>
        <p>
          We do not allow third-party tracking scripts, advertising pixels (e.g., Meta Pixel, Google Ads, TikTok Pixel), or session recording tools (e.g., Hotjar, FullStory) on our platform.
        </p>
      </section>

      <section id="7">
        <h2>7. Managing Cookies</h2>
        <p>
          You can set your browser to refuse all or some browser cookies, or to alert you when websites set or access cookies. However, if you disable or refuse the essential cookies we use, you will not be able to log in or use the core functionality of our Services.
        </p>
      </section>

      <section id="8">
        <h2>8. Updates to this Policy</h2>
        <p>
          If we decide in the future to implement non-essential cookies (such as analytics or marketing pixels), we will update this policy and implement a legally compliant consent mechanism that blocks such scripts until explicit opt-in consent is provided.
        </p>
      </section>

      <section id="9">
        <h2>9. Contact Us</h2>
        <p>If you have questions about our use of cookies, please contact us at:</p>
        <p>
          <strong>Email:</strong> {legalConfig.emails.privacy}<br/>
          <strong>Company:</strong> {legalConfig.entityName}<br/>
          <strong>Address:</strong> {legalConfig.address}
        </p>
      </section>
    </LegalPage>
  );
}
