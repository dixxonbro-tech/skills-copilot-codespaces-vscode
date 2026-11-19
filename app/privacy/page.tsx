import React from 'react';
import LegalPage from '@/components/legal/LegalPage';
import { legalConfig } from '@/lib/legal/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | upQue',
  description: 'Privacy Policy and Data Practices for upQue.',
  alternates: {
    canonical: 'https://upque.app/privacy',
  },
  openGraph: {
    title: 'Privacy Policy | upQue',
    url: 'https://upque.app/privacy',
  }
};

const SECTIONS = [
  { id: '1', title: '1. Introduction' },
  { id: '2', title: '2. Information We Collect' },
  { id: '3', title: '3. Information We Do Not Collect' },
  { id: '4', title: '4. How We Use Your Information' },
  { id: '5', title: '5. AI and Machine Learning' },
  { id: '6', title: '6. How We Share Your Information' },
  { id: '7', title: '7. Subprocessors' },
  { id: '8', title: '8. Cookies and Tracking' },
  { id: '9', title: '9. Data Retention and Security' },
  { id: '10', title: '10. Your Rights (CCPA/CPRA)' },
  { id: '11', title: '11. California Privacy Disclosures' },
  { id: '12', title: '12. Children\'s Privacy' },
  { id: '13', title: '13. Changes to this Policy' },
  { id: '14', title: '14. Contact Us' },
];

export default function PrivacyPolicy() {
  return (
    <LegalPage title="Privacy Policy" lastUpdated={legalConfig.effectiveDate} sections={SECTIONS}>
      <section id="1">
        <h2>1. Introduction</h2>
        <p>
          Welcome to {legalConfig.entityName} ("we," "our," or "us"). We are committed to protecting your personal information and your right to privacy. This Privacy Policy describes how we collect, use, and share information about you when you use our website (upque.app) and our event management application (collectively, the "Services").
        </p>
      </section>

      <section id="2">
        <h2>2. Information We Collect</h2>
        <p>We collect the following categories of personal information:</p>
        <ul>
          {legalConfig.dataCategories.map((cat, i) => (
            <li key={i}>{cat}</li>
          ))}
        </ul>
        <p>This data is collected directly from you when you register, use our Services, or interact with our support channels.</p>
      </section>

      <section id="3">
        <h2>3. Information We Do Not Collect</h2>
        <p id="3.2"><strong>3.2 Specific Exclusions:</strong> We explicitly <strong>do not collect</strong> the following information:</p>
        <ul>
          <li>We do not collect offline device location data or precise GPS coordinates.</li>
          <li>We do not collect sensitive personal information such as biometric data, health data, or government-issued IDs, unless explicitly provided by you as part of an event contract (which you control).</li>
          <li>We do not intentionally collect data from third-party data brokers.</li>
        </ul>
      </section>

      <section id="4">
        <h2>4. How We Use Your Information</h2>
        <p>We use the information we collect to:</p>
        <ul>
          <li>Provide, maintain, and improve our Services.</li>
          <li>Process transactions and manage your subscriptions.</li>
          <li>Communicate with you regarding updates, security alerts, and support.</li>
          <li>Enforce our Terms of Service and prevent fraudulent activities.</li>
        </ul>
      </section>

      <section id="5">
        <h2>5. AI and Machine Learning</h2>
        <p>
          Our Services may utilize artificial intelligence features (e.g., Google Gemini). 
          <strong>We ensure that customer content submitted to these features is not used to train the AI models.</strong> 
          We exclusively utilize paid, enterprise-grade AI quotas where the provider contractually commits to excluding your prompts and data from their model improvement processes.
        </p>
      </section>

      <section id="6">
        <h2>6. How We Share Your Information</h2>
        <p>We do not sell your personal information. We may share your information with:</p>
        <ul>
          <li><strong>Service Providers:</strong> Trusted third-party vendors who assist us in operating our Services (see Section 7).</li>
          <li><strong>Event Participants:</strong> Information shared within the application (e.g., timelines, vendor details) is visible to other authorized users (coordinators, vendors, clients) you grant access to.</li>
          <li><strong>Legal Obligations:</strong> If required by law, subpoena, or other legal processes.</li>
        </ul>
      </section>

      <section id="7">
        <h2>7. Subprocessors</h2>
        <p>We use the following subprocessors to deliver our Services:</p>
        <ul>
          {legalConfig.subprocessors.map((sub, i) => (
            <li key={i}><strong>{sub.name}</strong> - {sub.purpose} (Location: {sub.location})</li>
          ))}
        </ul>
      </section>

      <section id="8">
        <h2>8. Cookies and Tracking</h2>
        <p>
          We use "essential cookies" only, which are strictly necessary to provide the core functionality of our Services, such as maintaining user sessions and authentication. 
          We currently do not deploy tracking scripts or third-party analytics cookies. Please refer to our <a href="/cookies">Cookie Policy</a> for detailed information.
        </p>
      </section>

      <section id="9">
        <h2>9. Data Retention and Security</h2>
        <p>
          We retain your information only as long as necessary to fulfill the purposes outlined in this Privacy Policy. 
          Upon request for deletion, live data is removed within 30 days, and backups are cycled out within 90 days.
        </p>
        <p>
          In the event of a data breach compromising your personal information, we will notify affected individuals within 30 days, in accordance with California Civil Code § 1798.82 (as amended by SB 446).
        </p>
      </section>

      <section id="10">
        <h2>10. Your Rights (CCPA/CPRA)</h2>
        <p>
          Although we may not meet the statutory thresholds of the California Consumer Privacy Act (CCPA) or the California Privacy Rights Act (CPRA), we voluntarily extend the following rights to all our users:
        </p>
        <ul>
          <li><strong>Right to Know:</strong> You may request a copy of the specific pieces of personal information we have collected about you.</li>
          <li><strong>Right to Delete:</strong> You may request the deletion of your personal information, subject to certain legal exceptions.</li>
          <li><strong>Right to Correct:</strong> You may request correction of inaccurate personal data.</li>
          <li><strong>Right to Non-Discrimination:</strong> We will not discriminate against you for exercising your privacy rights.</li>
        </ul>
      </section>

      <section id="11">
        <h2>11. California Privacy Disclosures</h2>
        <p><strong>11.1 CalOPPA Do Not Track Signals:</strong> We do not track users over time and across third-party websites, and therefore do not respond to Do Not Track (DNT) signals.</p>
        <p><strong>11.2 Notice of Collection:</strong> The categories of data collected and purposes are outlined in Sections 2 and 4.</p>
        <p><strong>11.3 Request Timelines:</strong> If you submit a privacy request to us, we commit to acknowledging receipt within 10 business days, and providing a substantive response within 45 days.</p>
        <p><strong>11.6 Shine the Light:</strong> We are currently exempt from California Civil Code § 1798.83 ("Shine the Light") requirements as we employ fewer than 20 employees. Regardless, we do not share your personal information with third parties for their direct marketing purposes.</p>
      </section>

      <section id="12">
        <h2>12. Children's Privacy</h2>
        <p>
          Our Services are not intended for children under 13. We do not knowingly collect personal information from children under 13.
        </p>
      </section>

      <section id="13">
        <h2>13. Changes to this Policy</h2>
        <p>
          We may update this Privacy Policy from time to time. The updated version will be indicated by an updated "Effective Date" and will be effective as soon as it is accessible.
        </p>
      </section>

      <section id="14">
        <h2>14. Contact Us</h2>
        <p>If you have questions about this Privacy Policy, please contact us at:</p>
        <p>
          <strong>Email:</strong> {legalConfig.emails.privacy}<br/>
          <strong>Company:</strong> {legalConfig.entityName}<br/>
          <strong>Address:</strong> {legalConfig.address}
        </p>
      </section>
    </LegalPage>
  );
}
