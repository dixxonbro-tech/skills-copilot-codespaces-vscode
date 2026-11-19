import React from 'react';
import LegalPage from '@/components/legal/LegalPage';
import { legalConfig } from '@/lib/legal/config';
import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Data Processing Addendum | upQue',
  description: 'Data Processing Addendum for upQue.',
  alternates: {
    canonical: 'https://upque.app/dpa',
  },
  openGraph: {
    title: 'Data Processing Addendum | upQue',
    url: 'https://upque.app/dpa',
  }
};

const SECTIONS = [
  { id: '1', title: '1. Introduction and Scope' },
  { id: '2', title: '2. Definitions' },
  { id: '3', title: '3. Roles and Scope of Processing' },
  { id: '4', title: '4. Service Provider Obligations (CCPA/CPRA)' },
  { id: '5', title: '5. Subprocessing' },
  { id: '6', title: '6. Security' },
  { id: '7', title: '7. Data Subject Rights' },
  { id: '8', title: '8. Personal Data Breaches' },
  { id: '9', title: '9. Breach Notification' },
  { id: '10', title: '10. Audits and Certifications' },
  { id: '11', title: '11. Compliance Documentation' },
  { id: '12', title: '12. Deletion and Return of Data' },
  { id: '13', title: '13. Liability' },
  { id: '14', title: '14. General Provisions' },
  { id: 'annex-a', title: 'Annex A - Details of Processing' },
  { id: 'annex-b', title: 'Annex B - Security Measures' },
  { id: 'annex-c', title: 'Annex C - Subprocessors' },
  { id: 'annex-d', title: 'Annex D - Signature Block' },
];

export default function DPA() {
  return (
    <LegalPage title="Data Processing Addendum" lastUpdated={legalConfig.effectiveDate} sections={SECTIONS}>
      <div className="bg-muted p-4 rounded-md mb-8">
        <p className="font-semibold m-0">Signable PDF Version</p>
        <p className="text-sm text-muted-foreground m-0 mt-1">
          To execute this DPA, please download the <a href="/legal/upque-dpa-v1.pdf" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">PDF version</a>, sign it, and return it to {legalConfig.emails.legal}.
        </p>
      </div>

      <section id="1">
        <h2>1. Introduction and Scope</h2>
        <p>
          This Data Processing Addendum ("DPA") forms part of the Terms of Service between {legalConfig.entityName} ("Service Provider") and the customer ("Customer"). It governs the processing of personal data by Service Provider on behalf of Customer.
        </p>
      </section>

      <section id="2">
        <h2>2. Definitions</h2>
        <p>Capitalized terms not defined herein shall have the meaning set forth in the Terms of Service. Terms such as "Personal Data," "Processing," and "Service Provider" are defined under applicable privacy laws.</p>
      </section>

      <section id="3">
        <h2>3. Roles and Scope of Processing</h2>
        <p><strong>3.1</strong> Customer is the Business (or Controller) and Service Provider is the Service Provider (or Processor) with respect to Customer Data.</p>
        <p><strong>3.2</strong> Service Provider shall process Customer Data only as necessary to provide the Services pursuant to the Agreement, in accordance with 11 CCR § 7051.</p>
      </section>

      <section id="4">
        <h2>4. Service Provider Obligations (CCPA/CPRA)</h2>
        <p>Service Provider certifies that it understands and will comply with the following restrictions:</p>
        <ul>
          <li>Service Provider shall not sell or share Customer Data.</li>
          <li>Service Provider shall not retain, use, or disclose Customer Data for any purpose other than providing the Services specified in the Agreement.</li>
          <li>Service Provider shall not retain, use, or disclose Customer Data outside of the direct business relationship between the parties.</li>
          <li id="4.8"><strong>4.8 AI Model Training:</strong> Service Provider shall not use Customer Data (including prompts or uploaded content) to train or improve artificial intelligence models, including those operated by Subprocessors.</li>
        </ul>
      </section>

      <section id="5">
        <h2>5. Subprocessing</h2>
        <p>Customer authorizes Service Provider to use the Subprocessors listed in Annex C. Service Provider shall notify Customer of any intended changes concerning the addition or replacement of Subprocessors.</p>
      </section>

      <section id="6">
        <h2>6. Security</h2>
        <p>Service Provider shall implement and maintain appropriate technical and organizational security measures to protect Customer Data against accidental or unlawful destruction, loss, alteration, or unauthorized disclosure, as detailed in Annex B.</p>
      </section>

      <section id="7">
        <h2>7. Data Subject Rights</h2>
        <p>Service Provider shall provide reasonable assistance to Customer in responding to requests from data subjects exercising their privacy rights.</p>
      </section>

      <section id="8">
        <h2>8. Personal Data Breaches</h2>
        <p>Service Provider shall notify Customer without undue delay upon becoming aware of a personal data breach affecting Customer Data.</p>
      </section>

      <section id="9">
        <h2>9. Breach Notification</h2>
        <p id="9.1"><strong>9.1 Timeline:</strong> In the event of a verified personal data breach, Service Provider commits to notifying Customer within <strong>48 hours</strong> of discovery, enabling Customer to meet statutory obligations under California Civil Code § 1798.82.</p>
      </section>

      <section id="10">
        <h2>10. Audits and Certifications</h2>
        <p>Upon written request, Service Provider shall make available to Customer information reasonably necessary to demonstrate compliance with this DPA.</p>
      </section>

      <section id="11">
        <h2>11. Compliance Documentation</h2>
        <p id="11.1"><strong>11.1 Certifications:</strong> Service Provider shall plainly state which security certifications it actively holds. Service Provider relies on the robust compliance frameworks (e.g., SOC 2 Type II, ISO 27001) of its foundational subprocessors (Google Cloud, Supabase, Vercel) to secure underlying infrastructure, and implements application-level security best practices outlined in Annex B.</p>
      </section>

      <section id="12">
        <h2>12. Deletion and Return of Data</h2>
        <p>Upon termination of the Services, Customer has a 30-day window to export Customer Data. Following this window, Service Provider shall delete live Customer Data within 30 days. Immutable backups containing Customer Data are automatically rotated and permanently destroyed within 90 days.</p>
      </section>

      <section id="13">
        <h2>13. Liability</h2>
        <p>Each party's liability arising out of or related to this DPA is subject to the limitations of liability set forth in the Terms of Service.</p>
      </section>

      <section id="14">
        <h2>14. General Provisions</h2>
        <p>This DPA is governed by the laws stipulated in the Terms of Service.</p>
      </section>

      <hr className="my-10" />

      <section id="annex-a">
        <h3>Annex A - Details of Processing</h3>
        <p><strong>Subject Matter:</strong> Provision of the upQue event management platform.</p>
        <p><strong>Duration:</strong> The term of the Agreement plus the data retention periods in Section 12.</p>
        <p><strong>Nature and Purpose:</strong> To facilitate event coordination, timeline management, and vendor collaboration.</p>
        <p><strong>Data Categories:</strong> {legalConfig.dataCategories.join('; ')}.</p>
      </section>

      <section id="annex-b">
        <h3>Annex B - Security Measures</h3>
        <ul>
          <li>Encryption in transit using TLS 1.2 or higher.</li>
          <li>Strict HTTP Strict Transport Security (HSTS) enforcement.</li>
          <li>Content Security Policy (CSP) headers deployed to mitigate XSS attacks.</li>
          <li>Multi-Factor Authentication (MFA) required for all administrative access to production systems.</li>
          <li>Automated daily backups with encrypted storage.</li>
          <li>Documented and maintained written incident response plan.</li>
        </ul>
      </section>

      <section id="annex-c">
        <h3>Annex C - Subprocessors</h3>
        <ul>
          {legalConfig.subprocessors.map((sub, i) => (
            <li key={i}><strong>{sub.name}</strong>: {sub.purpose} ({sub.location})</li>
          ))}
        </ul>
      </section>

      <section id="annex-d">
        <h3>Annex D - Signature Block</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8 border-t pt-8">
          <div>
            <p className="font-bold mb-4">Customer</p>
            <p>Signature: ______________________</p>
            <p>Name: _________________________</p>
            <p>Title: __________________________</p>
            <p>Date: __________________________</p>
          </div>
          <div>
            <p className="font-bold mb-4">Service Provider ({legalConfig.entityName})</p>
            <p>Signature: ______________________</p>
            <p>Name: [TODO]</p>
            <p>Title: [TODO]</p>
            <p>Date: __________________________</p>
          </div>
        </div>
      </section>
    </LegalPage>
  );
}
