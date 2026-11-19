import React from 'react';
import LegalPage from '@/components/legal/LegalPage';
import { legalConfig } from '@/lib/legal/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service | upQue',
  description: 'Terms of Service for upQue.',
  alternates: {
    canonical: 'https://upque.app/terms',
  },
  openGraph: {
    title: 'Terms of Service | upQue',
    url: 'https://upque.app/terms',
  }
};

const SECTIONS = [
  { id: '1', title: '1. Agreement to Terms' },
  { id: '2', title: '2. Description of Service' },
  { id: '3', title: '3. Account Registration' },
  { id: '4', title: '4. User Conduct and Restrictions' },
  { id: '5', title: '5. Fees and Automatic Renewal' },
  { id: '6', title: '6. Data Rights and Export' },
  { id: '7', title: '7. Intellectual Property' },
  { id: '8', title: '8. User Content' },
  { id: '9', title: '9. Third-Party Integrations' },
  { id: '10', title: '10. Offline Operations and Conflict Resolution' },
  { id: '11', title: '11. Termination' },
  { id: '12', title: '12. Disclaimer of Warranties' },
  { id: '13', title: '13. Indemnification' },
  { id: '14', title: '14. Event-Specific Liabilities' },
  { id: '15', title: '15. Beta Features' },
  { id: '16', title: '16. Feedback' },
  { id: '17', title: '17. Limitation of Liability' },
  { id: '18', title: '18. Governing Law and Venue' },
  { id: '19', title: '19. Severability' },
  { id: '20', title: '20. Entire Agreement' },
  { id: '21', title: '21. Contact Information' },
];

export default function TermsOfService() {
  return (
    <LegalPage title="Terms of Service" lastUpdated={legalConfig.effectiveDate} sections={SECTIONS}>
      <section id="1">
        <h2>1. Agreement to Terms</h2>
        <p>
          By accessing or using the upQue application, website, and related services (the "Services") provided by {legalConfig.entityName} ("we," "us," or "our"), you agree to be bound by these Terms of Service. If you do not agree to these Terms, do not use our Services.
        </p>
      </section>

      <section id="2">
        <h2>2. Description of Service</h2>
        <p>
          upQue is an event management platform that facilitates collaboration between event planners (Masterminds/Coordinators), vendors, DJs, and clients.
        </p>
      </section>

      <section id="3">
        <h2>3. Account Registration</h2>
        <p>
          You must provide accurate and complete information when creating an account. You are responsible for safeguarding your credentials and for all activities that occur under your account.
        </p>
      </section>

      <section id="4">
        <h2>4. User Conduct and Restrictions</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Use the Services for any illegal or unauthorized purpose.</li>
          <li>Interfere with or disrupt the integrity or performance of the Services.</li>
          <li>Attempt to gain unauthorized access to the Services or related systems.</li>
        </ul>
      </section>

      <section id="5">
        <h2>5. Fees and Automatic Renewal</h2>
        <p><strong>5.1 Fees:</strong> Certain aspects of the Services are provided for a fee on a subscription basis.</p>
        <p><strong>5.2 Free Trials:</strong> We may offer a 14-day trial without requiring payment details upfront. If your trial requires payment details, you will be notified before the first charge.</p>
        <p id="5.3">
          <strong>5.3 Automatic Renewal and Cancellation:</strong> By subscribing, you agree to an automatically renewing subscription. Your payment method will be charged the agreed-upon price at the specified frequency (e.g., monthly or annually) until you cancel. 
          <strong> You may cancel your subscription at any time using the self-serve cancellation mechanism located in your account billing settings.</strong> Cancellations must be made before the next billing cycle to avoid further charges.
        </p>
      </section>

      <section id="6">
        <h2>6. Data Rights and Export</h2>
        <p>
          <strong>6.1 Ownership:</strong> You retain all rights to the data and content you upload to the Services.
        </p>
        <p id="6.3">
          <strong>6.3 Data Export:</strong> Upon termination or cancellation of your account, you will have a 30-day window to export your data from the platform. After this period, your data will be permanently deleted in accordance with our Data Processing Addendum.
        </p>
      </section>

      <section id="7">
        <h2>7. Intellectual Property</h2>
        <p>
          The Services, including its original content, features, functionality, and design, are owned by {legalConfig.entityName} and are protected by copyright, trademark, and other intellectual property laws.
        </p>
      </section>

      <section id="8">
        <h2>8. User Content</h2>
        <p>
          You grant us a limited, non-exclusive license to host, display, and process your content solely for the purpose of providing the Services to you and your authorized collaborators.
        </p>
      </section>

      <section id="9">
        <h2>9. Third-Party Integrations</h2>
        <p>
          Our Services may contain links or integrations to third-party services. We are not responsible for the content, privacy policies, or practices of any third-party websites or services.
        </p>
      </section>

      <section id="10">
        <h2>10. Offline Operations and Conflict Resolution</h2>
        <p>
          [TODO — describe the actual conflict-resolution behaviour when two coordinators edit the same timeline offline and sync back to the server. e.g. "last-write-wins", "conflict flagging", etc.]
        </p>
      </section>

      <section id="11">
        <h2>11. Termination</h2>
        <p>
          We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.
        </p>
      </section>

      <section id="12">
        <h2>12. Disclaimer of Warranties</h2>
        <p>
          The Services are provided "AS IS" and "AS AVAILABLE" without warranties of any kind, whether express or implied.
        </p>
      </section>

      <section id="13">
        <h2>13. Indemnification</h2>
        <p>
          You agree to defend, indemnify, and hold harmless {legalConfig.entityName} and its licensees, licensors, employees, contractors, agents, officers, and directors from any claims arising from your use of the Services or breach of these Terms.
        </p>
      </section>

      <section id="14">
        <h2>14. Event-Specific Liabilities</h2>
        <p>
          We provide software to facilitate event management. We are not a party to any agreements between planners, clients, vendors, or DJs, and we accept no liability for the actual execution, safety, or outcomes of any events planned using our Services.
        </p>
      </section>

      <section id="15">
        <h2>15. Beta Features</h2>
        <p>
          We may offer beta features. These are provided for testing purposes and may be modified or removed at our discretion without notice.
        </p>
      </section>

      <section id="16">
        <h2>16. Feedback</h2>
        <p>
          Any feedback, comments, or suggestions you may provide regarding the Services is entirely voluntary, and we will be free to use such feedback without any obligation to you.
        </p>
      </section>

      <section id="17">
        <h2>17. Limitation of Liability</h2>
        <p id="17.2">
          <strong>17.2 Liability Cap:</strong> To the maximum extent permitted by applicable law, in no event shall {legalConfig.entityName}'s aggregate liability exceed the amount you paid us for the Services in the <strong>twelve (12) months</strong> immediately preceding the event giving rise to the claim.
        </p>
      </section>

      <section id="18">
        <h2>18. Governing Law and Venue</h2>
        <p id="18.2">
          <strong>18.2 Jurisdiction:</strong> These Terms shall be governed and construed in accordance with the laws of the State of California, without regard to its conflict of law provisions. Any legal action or proceeding arising under these Terms will be brought exclusively in the state or federal courts located in <strong>Santa Clara County, California</strong>, and the parties hereby irrevocably consent to the personal jurisdiction and venue therein. We expressly opt out of binding arbitration to preserve our right to seek immediate injunctive relief and maintain formal legal precedent.
        </p>
      </section>

      <section id="19">
        <h2>19. Severability</h2>
        <p>
          If any provision of these Terms is held to be invalid or unenforceable by a court, the remaining provisions of these Terms will remain in effect.
        </p>
      </section>

      <section id="20">
        <h2>20. Entire Agreement</h2>
        <p>
          These Terms, along with our Privacy Policy and Data Processing Addendum (if applicable), constitute the entire agreement between us regarding our Services.
        </p>
      </section>

      <section id="21">
        <h2>21. Contact Information</h2>
        <p>If you have any questions about these Terms, please contact us at:</p>
        <p>
          <strong>Email:</strong> {legalConfig.emails.legal}<br/>
          <strong>Company:</strong> {legalConfig.entityName}<br/>
          <strong>Address:</strong> {legalConfig.address}
        </p>
      </section>
    </LegalPage>
  );
}
