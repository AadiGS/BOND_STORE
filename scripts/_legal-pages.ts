/**
 * Long-form legal page content for the 5 statutory pages.
 *
 * Each page is structured as a sequence of LegalNode entries (h2 / h3 / p)
 * that the Lexical renderer + Phase 10 ToC extractor both understand.
 *
 * Placeholder tokens of the form {{compliance.path.to.field}} are emitted as
 * literal text in the rendered article. They are NOT auto-resolved by the
 * front-end; the admin is expected to either:
 *   (a) leave them as-is on day one and fix copy after legal review, or
 *   (b) wire up a substitution layer (post-launch enhancement) that maps
 *       tokens to live Compliance global values at render time.
 *
 * The strict choice to keep them literal here means HR4 is honoured by
 * default — no specific number is hardcoded into source.
 */

import type { LegalNode } from '../globals/_lexical'

export type LegalPageDef = {
  slug: string
  title: string
  metaTitle: string
  metaDescription: string
  adminNote: string
  nodes: LegalNode[]
}

const ADMIN_NOTE =
  'Content drafted from DPDP Act 2023 + SEBI referral-partner disclosure templates. Recommend review by qualified legal/compliance counsel before public launch. Update specific values (officer names, response timelines, principal broker registration numbers, retention periods) via the Compliance global so all pages stay in sync.'

const grievanceFooter = (): LegalNode[] => [
  {
    type: 'p',
    text: 'For questions about this policy, contact our Grievance Officer at {{compliance.grievanceOfficer.email}} or {{compliance.grievanceOfficer.phone}}.',
  },
  { type: 'p', text: 'Last updated: {{lastUpdated}}' },
]

/* ───────────────────────────── Privacy Policy ───────────────────────────── */

const privacyNodes: LegalNode[] = [
  {
    type: 'p',
    text: 'This Privacy Policy describes how Satyakii Finadvisors LLP ("Satyakii", "we", "our", "us") collects, uses, discloses, and safeguards your personal data when you access or interact with our website. It is published in accordance with the Digital Personal Data Protection Act, 2023 ("DPDP Act"), the Information Technology Act, 2000, and applicable rules made thereunder.',
  },
  {
    type: 'p',
    text: 'By accessing this website or submitting personal information through it, you acknowledge that you have read and understood this Privacy Policy. If you do not agree with any part of it, you must discontinue use of the website and not submit personal information.',
  },

  { type: 'h2', text: 'Identity of the Data Fiduciary' },
  {
    type: 'p',
    text: 'For the purposes of the DPDP Act, the Data Fiduciary in respect of personal data collected through this website is Satyakii Finadvisors LLP, a limited liability partnership incorporated in India, having LLP Registration Number {{compliance.llpRegistrationNumber}}. Satyakii operates as a registered sub-broker of {{compliance.prudentCorporate.legalName}} (SEBI Registration: {{compliance.prudentCorporate.sebiRegistrationNumber}}), and as a referral partner for {{compliance.smcGlobal.legalName}} (SEBI Registration: {{compliance.smcGlobal.sebiRegistrationNumber}}) and {{compliance.kediaCapital.legalName}} (SEBI Registration: {{compliance.kediaCapital.sebiRegistrationNumber}}).',
  },
  {
    type: 'p',
    text: 'The contact details of our Grievance Officer designated under the DPDP Act and applicable IT Rules are provided at the end of this policy and on our Grievance Redressal page.',
  },

  { type: 'h2', text: 'Categories of Personal Data Collected' },
  {
    type: 'p',
    text: 'We collect only the personal data necessary to respond to enquiries, deliver the information services offered by this website, comply with applicable law, and operate the website securely. The categories of personal data we may collect are set out below.',
  },
  { type: 'h3', text: 'Information you provide directly' },
  {
    type: 'p',
    text: 'When you submit an enquiry through our website, we collect your name, email address, mobile telephone number, city, postal PIN code (optional), indicative investment amount range, investment horizon, the product context of your enquiry (the specific bond, mutual fund, or other product page you were viewing), and any free-text message you choose to share. You may also indicate your communication preferences for contact, marketing, and WhatsApp updates as three independent consents.',
  },
  { type: 'h3', text: 'Information collected automatically' },
  {
    type: 'p',
    text: 'When you visit the website we collect, by automatic means, your Internet Protocol address, browser type and version, operating system, device identifiers, the pages of the website you view, the time and duration of each visit, the referring URL, and similar diagnostic information. This information is collected through server logs and cookies (see our Cookie Policy for details).',
  },
  { type: 'h3', text: 'Information from third parties' },
  {
    type: 'p',
    text: 'We do not, at present, obtain personal data about you from third-party data brokers. If you reach our website through a search engine, social media platform, or affiliate referral, we may receive limited referral information from those services in the form of UTM parameters or HTTP referrer headers.',
  },

  { type: 'h2', text: 'Purposes of Processing' },
  {
    type: 'p',
    text: 'We process personal data only for specific, lawful purposes communicated to you at or before the time of collection. The purposes are as follows.',
  },
  { type: 'h3', text: 'Responding to your enquiry' },
  {
    type: 'p',
    text: 'Information you submit through an enquiry form is used to contact you about the product you enquired about, share related information, and route your enquiry to the appropriate principal broker for offline processing.',
  },
  { type: 'h3', text: 'Service delivery and follow-up' },
  {
    type: 'p',
    text: 'Where you have given consent for marketing communications or WhatsApp updates, we may use your contact details to send you periodic updates about new offerings, market commentary, and educational content. You may withdraw these consents at any time using the unsubscribe link in our emails or by writing to our Grievance Officer.',
  },
  { type: 'h3', text: 'Compliance and record-keeping' },
  {
    type: 'p',
    text: 'We retain certain information to comply with our recordkeeping obligations as a registered sub-broker and referral partner and to evidence consent and lawful basis of processing under the DPDP Act.',
  },
  { type: 'h3', text: 'Website operation and security' },
  {
    type: 'p',
    text: 'Automatically collected information (IP address, browser data, server logs) is used to operate the website, prevent fraud and abuse, detect security incidents, and improve performance and reliability.',
  },
  { type: 'h3', text: 'Analytics, with consent' },
  {
    type: 'p',
    text: 'Where you have given explicit consent through our cookie banner, we use a privacy-respecting analytics service to understand aggregate usage patterns. Analytics processing does not identify you individually and you may decline this category of cookies without affecting access to the website.',
  },

  { type: 'h2', text: 'Legal Basis for Processing' },
  {
    type: 'p',
    text: 'Under the DPDP Act, we process personal data only on the basis of your free, specific, informed, unconditional, and unambiguous consent, or where the processing is otherwise permitted by law as a legitimate use. The principal grounds we rely on are:',
  },
  {
    type: 'p',
    text: 'Consent — for collecting and processing enquiry information, sending marketing communications, and storing optional non-essential cookies. Consent is captured separately for each purpose and may be withdrawn at any time.',
  },
  {
    type: 'p',
    text: 'Legitimate use — for processing required to fulfil services that you have specifically requested (such as responding to your enquiry), to comply with our legal and regulatory obligations as a registered sub-broker and referral partner, and to respond to medical or other emergencies if applicable.',
  },

  { type: 'h2', text: 'Categories of Recipients' },
  {
    type: 'p',
    text: 'Personal data is shared only with parties that have a legitimate need to receive it for the purposes set out in this policy. The categories of recipients are listed below.',
  },
  {
    type: 'p',
    text: 'Principal brokers, namely {{compliance.smcGlobal.legalName}}, {{compliance.prudentCorporate.legalName}}, and {{compliance.kediaCapital.legalName}}, who execute transactions you initiate offline pursuant to enquiries shared through this website. These entities are SEBI-registered intermediaries and bound by their own privacy frameworks.',
  },
  {
    type: 'p',
    text: 'Authorised service providers, including our email delivery provider for transactional and marketing emails, our hosting and infrastructure provider, and our analytics provider (where you have consented to analytics cookies). Each provider is bound by contractual obligations of confidentiality and data protection consistent with the DPDP Act.',
  },
  {
    type: 'p',
    text: 'Regulatory or law-enforcement authorities, where disclosure is required to comply with a lawful request, court order, or regulatory directive.',
  },
  {
    type: 'p',
    text: 'We do not sell personal data to third parties for marketing purposes.',
  },

  { type: 'h2', text: 'Data Retention' },
  {
    type: 'p',
    text: 'Personal data is retained only for as long as necessary to fulfil the purposes for which it was collected, to comply with our legal and regulatory recordkeeping obligations, or to resolve any disputes that may arise.',
  },
  {
    type: 'p',
    text: 'Enquiry records, including the personal data submitted with them and the consent records associated with them, are retained for a period of {{compliance.retention.leadsYears}} years from the date of enquiry, after which they are deleted or anonymised unless we are required to retain them longer under applicable law (such as a regulatory investigation or pending litigation).',
  },
  {
    type: 'p',
    text: 'Server logs and similar diagnostic information are retained for {{compliance.retention.serverLogsDays}} days for security and fraud-prevention purposes, and then either deleted or anonymised.',
  },
  {
    type: 'p',
    text: 'Audit logs of administrative actions on the website are retained for {{compliance.retention.auditLogsDays}} days. Cookie consent records are retained for the lifetime of the consent cookie (see our Cookie Policy).',
  },

  { type: 'h2', text: 'Cross-Border Transfers' },
  {
    type: 'p',
    text: 'Personal data collected through this website is stored on infrastructure located in India by default. Where any service provider we engage processes data outside India, such processing is governed by contractual safeguards consistent with the standards set under the DPDP Act and any rules notified thereunder by the Central Government. We will not transfer your personal data outside India to any country or territory that the Central Government has restricted under the DPDP Act.',
  },

  { type: 'h2', text: 'Your Rights as a Data Principal' },
  {
    type: 'p',
    text: 'Subject to applicable conditions and exemptions under the DPDP Act, you, as a Data Principal, have the following rights in respect of your personal data:',
  },
  { type: 'h3', text: 'Right to access' },
  {
    type: 'p',
    text: 'You may request a summary of the personal data we are processing about you and the categories of recipients with whom it has been shared.',
  },
  { type: 'h3', text: 'Right to correction and erasure' },
  {
    type: 'p',
    text: 'You may request correction of inaccurate or misleading personal data, completion of incomplete personal data, updation of personal data, and erasure of personal data that is no longer necessary for the purposes for which it was processed (unless retention is required by law).',
  },
  { type: 'h3', text: 'Right to withdraw consent' },
  {
    type: 'p',
    text: 'Where processing is based on your consent, you may withdraw that consent at any time. Withdrawal will not affect the lawfulness of processing carried out before withdrawal but will stop further processing on that ground. You can withdraw marketing consent at any time using the unsubscribe link in our emails.',
  },
  { type: 'h3', text: 'Right of grievance redressal' },
  {
    type: 'p',
    text: 'You may file a complaint with our Grievance Officer regarding any aspect of our processing of your personal data. We will acknowledge and address your grievance within the timelines committed on our Grievance Redressal page.',
  },
  { type: 'h3', text: 'Right of nomination' },
  {
    type: 'p',
    text: 'You may nominate any individual who shall, in the event of your death or incapacity, exercise your rights under the DPDP Act in your place. To exercise this right, please write to our Grievance Officer.',
  },
  { type: 'h3', text: 'How to exercise your rights' },
  {
    type: 'p',
    text: 'To exercise any of the above rights, send a written request to our Grievance Officer at {{compliance.grievanceOfficer.email}}. We may, where necessary, ask for additional information to verify your identity before acting on the request.',
  },

  { type: 'h2', text: 'Cookies' },
  {
    type: 'p',
    text: 'We use a limited set of cookies to operate the website, remember your preferences, and (with your consent) understand aggregate usage. A detailed description of each cookie, its purpose, and its retention period is set out in our Cookie Policy, which forms part of this Privacy Policy by reference.',
  },

  { type: 'h2', text: "Children's Data" },
  {
    type: 'p',
    text: 'The website and its services are not directed to, and we do not knowingly collect personal data from, persons below the age of eighteen years. The enquiry form requires confirmation of age. If you believe that a person below eighteen years has submitted personal data through our website, please contact our Grievance Officer so that we can promptly delete the data.',
  },

  { type: 'h2', text: 'Security Measures' },
  {
    type: 'p',
    text: 'We adopt reasonable technical and organisational measures to protect personal data against accidental or unlawful destruction, loss, alteration, unauthorised disclosure, or unauthorised access. These measures include, without limitation: encryption of data in transit using TLS, encryption of data at rest, role-based access control limiting access to authorised personnel only, secure password storage using cryptographic hashing, audit logging of administrative actions, dependency security audits, and a documented incident response procedure.',
  },
  {
    type: 'p',
    text: 'No method of transmission over the internet or storage on electronic media is fully secure. While we strive to use commercially reasonable means to protect your personal data, we cannot guarantee its absolute security.',
  },

  { type: 'h2', text: 'Changes to this Policy' },
  {
    type: 'p',
    text: 'We may revise this Privacy Policy from time to time to reflect changes in law, our services, or our practices. Material changes will be communicated through a prominent notice on the website and, where appropriate, by direct notification to the email address on record for enquiries where you have given marketing consent. Continued use of the website after the effective date of a revision constitutes acknowledgement of the revised policy.',
  },

  { type: 'h2', text: 'Grievance Officer' },
  {
    type: 'p',
    text: 'In accordance with the DPDP Act and applicable rules, Satyakii has designated a Grievance Officer to address your queries and complaints regarding the processing of your personal data. The Grievance Officer can be reached at:',
  },
  { type: 'p', text: 'Name: {{compliance.grievanceOfficer.name}}' },
  {
    type: 'p',
    text: 'Designation: {{compliance.grievanceOfficer.designation}}',
  },
  { type: 'p', text: 'Email: {{compliance.grievanceOfficer.email}}' },
  { type: 'p', text: 'Phone: {{compliance.grievanceOfficer.phone}}' },
  {
    type: 'p',
    text: 'Postal address: {{compliance.registeredAddress}}',
  },
  {
    type: 'p',
    text: 'We will acknowledge receipt of your grievance within {{compliance.grievanceOfficer.acknowledgementTimelineDays}} working days and substantively respond within {{compliance.grievanceOfficer.responseTimelineDays}} working days from the date of receipt.',
  },

  ...grievanceFooter(),
]

/* ───────────────────────────── Terms of Use ───────────────────────────── */

const termsNodes: LegalNode[] = [
  {
    type: 'p',
    text: 'These Terms of Use ("Terms") govern your access to and use of the website operated by Satyakii Finadvisors LLP ("Satyakii", "we", "our", "us"). By accessing, browsing, or otherwise interacting with this website, you agree to be bound by these Terms. If you do not agree with any part of these Terms, you must not access or use the website.',
  },

  { type: 'h2', text: 'Identity and Contact' },
  {
    type: 'p',
    text: 'This website is operated by Satyakii Finadvisors LLP, a limited liability partnership incorporated under the laws of India, having LLP Registration Number {{compliance.llpRegistrationNumber}}, PAN {{compliance.panNumber}}, and registered office at {{compliance.registeredAddress}}. You may contact us through the details provided on our Grievance Redressal page.',
  },

  { type: 'h2', text: 'Nature of Services' },
  {
    type: 'p',
    text: 'This website provides an information catalog of listed bonds, mutual funds, and other financial products distributed by our principal brokers, together with educational content and an enquiry facility through which you may request to be contacted offline. The website is a lead-generation and information channel and is NOT itself a transaction platform.',
  },
  {
    type: 'p',
    text: 'Satyakii operates as a registered sub-broker of {{compliance.prudentCorporate.legalName}} (SEBI Registration: {{compliance.prudentCorporate.sebiRegistrationNumber}}), and as a referral partner for {{compliance.smcGlobal.legalName}} (SEBI Registration: {{compliance.smcGlobal.sebiRegistrationNumber}}) and {{compliance.kediaCapital.legalName}} (SEBI Registration: {{compliance.kediaCapital.sebiRegistrationNumber}}). Satyakii is NOT a SEBI-registered Investment Adviser, a SEBI-registered Research Analyst, or an Online Bond Platform Provider. Nothing on this website constitutes investment advice, research, or a recommendation to buy, sell, or hold any security.',
  },
  {
    type: 'p',
    text: 'Any transaction in any product featured on this website is executed offline through the relevant principal broker pursuant to a separate agreement between you and that principal broker. The terms of that agreement, and the regulatory framework applicable to that principal broker, govern your transactional relationship.',
  },

  { type: 'h2', text: 'User Eligibility' },
  {
    type: 'p',
    text: 'To use this website you must be eighteen years of age or older, of sound mind, and competent to enter into a binding contract under the Indian Contract Act, 1872. You must be a resident of, or otherwise lawfully present in, a jurisdiction in which use of this website is permitted. You may not use this website if any law applicable to you prohibits your access to or use of the type of information or services offered.',
  },

  { type: 'h2', text: 'Permitted Use' },
  {
    type: 'p',
    text: 'You may access this website to view information about products offered by our principal brokers, read educational content, submit enquiries, and otherwise interact with features made publicly available. Use of the website for any other purpose requires our prior written consent.',
  },
  { type: 'h3', text: 'Prohibited use' },
  {
    type: 'p',
    text: 'You shall not, and shall not attempt to or facilitate any third party to: (a) scrape, harvest, or otherwise extract content from this website by automated means; (b) interfere with the operation of the website or any user\'s access to it; (c) reverse engineer, decompile, or attempt to derive source code from any portion of the website; (d) misrepresent yourself, impersonate any person, or provide false information when submitting an enquiry; (e) use the website to transmit any virus, malware, or harmful code; (f) collect personal data of other users; (g) use the website or any content thereon for any unauthorised commercial purpose; or (h) violate any applicable law, regulation, or contractual obligation through use of the website.',
  },

  { type: 'h2', text: 'Indicative Nature of All Prices, Yields, and Rates' },
  {
    type: 'p',
    text: 'All prices, yields, coupons, returns, fees, charges, rates, ratings, and other quantitative data presented on this website are INDICATIVE only. They are sourced from issuers, asset management companies, rating agencies, or our principal brokers, typically as of the previous trading day or the most recent available reference date, and are subject to change without notice.',
  },
  {
    type: 'p',
    text: 'Actual values realised on any transaction may differ from the indicative values shown on this website due to, among other factors, market movements between the time of viewing and the time of execution, minimum lot sizes, settlement conventions, holding period, applicable charges, taxes, and individual circumstances. You must verify all values independently with the relevant principal broker, issuer, or asset management company before transacting.',
  },

  { type: 'h2', text: 'No Guarantee of Returns or Principal Safety' },
  {
    type: 'p',
    text: 'No product information on this website constitutes a representation or warranty by Satyakii that any specified return will be realised or that the principal amount invested will be preserved. Investing in securities involves risk, including the risk of partial or total loss of capital. Past performance is not indicative of future returns.',
  },

  { type: 'h2', text: 'Market Risk Disclosure' },
  {
    type: 'p',
    text: 'Investments in securities market are subject to market risks. Read all the related documents carefully before investing.',
  },
  {
    type: 'p',
    text: 'In addition, mutual fund investments are subject to market risks, read all scheme-related documents carefully. Past performance of any mutual fund scheme is not indicative of its future performance.',
  },

  { type: 'h2', text: 'Conflict of Interest Disclosure' },
  {
    type: 'p',
    text: 'You acknowledge that Satyakii, in its capacity as a registered sub-broker of {{compliance.prudentCorporate.legalName}} and a referral partner for {{compliance.smcGlobal.legalName}} and {{compliance.kediaCapital.legalName}}, may receive sub-brokerage, brokerage, referral fees, commissions, or other consideration from its principal brokers in connection with transactions or enquiries made through this website. Satyakii does not hold client money or securities; settlement of any transaction is carried out by the relevant principal broker.',
  },
  {
    type: 'p',
    text: 'This commercial relationship may create a conflict of interest in respect of the products featured, the prominence with which they are featured, and the information presented about them. We endeavour to mitigate such conflicts through clear product disclosure, the indicative nature of all rates and yields shown, and the inclusion of risks and limitations alongside each product. You should consider this disclosure when evaluating any information presented on this website.',
  },

  { type: 'h2', text: 'Intellectual Property' },
  {
    type: 'p',
    text: 'All content on this website, including text, images, graphics, logos, design elements, code, data compilations, and the arrangement thereof (collectively, "Site Content"), is the property of Satyakii or its licensors and is protected by Indian and international intellectual property laws. The Satyakii name, logo, and related marks are trade marks of Satyakii Finadvisors LLP.',
  },
  {
    type: 'p',
    text: 'You may not reproduce, modify, distribute, publicly display, publicly perform, transmit, sell, license, create derivative works of, or otherwise exploit any Site Content without our prior written consent, except for personal, non-commercial use of publicly available information in a manner that is consistent with these Terms.',
  },

  { type: 'h2', text: 'User-Generated Content' },
  {
    type: 'p',
    text: 'The website does not, at present, accept user-generated content such as comments, reviews, ratings, or forum posts. If such functionality is introduced in future, separate terms governing user-generated content will be published on this page.',
  },

  { type: 'h2', text: 'Disclaimers and Limitation of Liability' },
  {
    type: 'p',
    text: 'The website and all Site Content are provided on an "as is" and "as available" basis. To the maximum extent permitted by applicable law, Satyakii disclaims all warranties of any kind, whether express or implied, including any warranties of merchantability, fitness for a particular purpose, non-infringement, accuracy, completeness, or uninterrupted availability of the website.',
  },
  {
    type: 'p',
    text: 'To the maximum extent permitted by applicable law, in no event shall Satyakii, its partners, employees, agents, or affiliates be liable for any indirect, incidental, special, consequential, exemplary, or punitive damages, or for any loss of profits, revenue, data, goodwill, or business opportunities, arising out of or relating to your use of or inability to use this website, even if Satyakii has been advised of the possibility of such damages.',
  },
  {
    type: 'p',
    text: 'Where applicable law does not permit the exclusion of certain warranties or the limitation of liability for certain types of damages, the foregoing exclusions and limitations apply only to the maximum extent permitted by that applicable law. Please also refer to our Disclaimers page for product-specific risk disclosures.',
  },

  { type: 'h2', text: 'Indemnification' },
  {
    type: 'p',
    text: 'You agree to indemnify, defend, and hold harmless Satyakii, its partners, employees, agents, and affiliates from and against all claims, damages, losses, liabilities, costs, and expenses (including reasonable legal fees) arising out of or relating to: (a) your access to or use of the website; (b) your breach of these Terms; (c) your violation of any law or the rights of any third party; or (d) any content or information you submit through the website.',
  },

  { type: 'h2', text: 'Termination of Access' },
  {
    type: 'p',
    text: 'Satyakii may suspend or terminate your access to the website, in whole or in part, at any time and without prior notice, where Satyakii has a reasonable belief that you have breached these Terms or any applicable law, or where suspension is necessary to protect the security or integrity of the website or its users. Sections of these Terms that by their nature should survive termination shall survive, including without limitation provisions on intellectual property, disclaimers, limitation of liability, indemnification, and governing law.',
  },

  { type: 'h2', text: 'Governing Law and Jurisdiction' },
  {
    type: 'p',
    text: 'These Terms and any dispute or claim arising out of or in connection with them (whether contractual or non-contractual) shall be governed by and construed in accordance with the laws of India. Subject to the indemnification and dispute-resolution provisions herein, the courts at Mumbai shall have exclusive jurisdiction to settle any such dispute or claim.',
  },

  { type: 'h2', text: 'Amendment of Terms' },
  {
    type: 'p',
    text: 'Satyakii reserves the right to amend, modify, or replace these Terms at any time, in whole or in part, by publishing the revised Terms on this website. Material changes will be highlighted on the website. Your continued use of the website after the effective date of a revision constitutes your acceptance of the revised Terms. If you do not agree with any revision, you must stop using the website.',
  },

  { type: 'h2', text: 'Severability and Entire Agreement' },
  {
    type: 'p',
    text: 'If any provision of these Terms is held by a court of competent jurisdiction to be invalid, illegal, or unenforceable, the remaining provisions shall continue in full force and effect, and the invalid, illegal, or unenforceable provision shall be deemed modified to the minimum extent necessary to make it valid, legal, and enforceable while preserving its intent.',
  },
  {
    type: 'p',
    text: 'These Terms, together with the Privacy Policy, the Cookie Policy, the Disclaimers, the Grievance Redressal page, and any other policy or notice referenced herein or expressly published on the website as forming part of these Terms, constitute the entire agreement between you and Satyakii in respect of your use of the website and supersede all prior or contemporaneous understandings, representations, and agreements, whether oral or written, on the same subject matter.',
  },

  ...grievanceFooter(),
]

/* ───────────────────────────── Disclaimers ───────────────────────────── */

const disclaimerNodes: LegalNode[] = [
  {
    type: 'p',
    text: 'This Disclaimers page sets out important limitations and qualifications on the information published on the website operated by Satyakii Finadvisors LLP ("Satyakii", "we", "our", "us"). It supplements, and should be read together with, our Terms of Use, Privacy Policy, and Cookie Policy.',
  },

  { type: 'h2', text: 'General Disclaimer' },
  {
    type: 'p',
    text: 'All information published on this website is provided for general informational purposes only. It does not take into account your specific financial situation, investment objectives, risk profile, or tax circumstances. It is not, and must not be construed as, personalised investment advice, financial planning, accounting, legal, or tax advice. You should seek advice from qualified professionals before acting on any information contained on this website.',
  },

  { type: 'h2', text: 'Not Investment Advice' },
  {
    type: 'p',
    text: 'Satyakii is a registered sub-broker of {{compliance.prudentCorporate.legalName}} and a referral partner for {{compliance.smcGlobal.legalName}} and {{compliance.kediaCapital.legalName}}. Satyakii is NOT a SEBI-registered Investment Adviser under the SEBI (Investment Advisers) Regulations, 2013, and is NOT a SEBI-registered Research Analyst under the SEBI (Research Analysts) Regulations, 2014. No content on this website constitutes investment advice, a recommendation, or a research report within the meaning of those regulations.',
  },

  { type: 'h2', text: 'Not a Registered OBPP' },
  {
    type: 'p',
    text: 'Satyakii is NOT registered with SEBI as an Online Bond Platform Provider ("OBPP") and this website does NOT operate as an OBPP. Bond listings shown on this website are for information only; any execution is carried out offline through our principal brokers, who are themselves regulated intermediaries.',
  },

  { type: 'h2', text: 'Indicative Nature of All Quantitative Data' },
  {
    type: 'p',
    text: 'All prices, yields, coupons, returns, fees, charges, rates, ratings, NAV, AUM figures, and other quantitative data presented on this website are INDICATIVE only. These values are typically sourced as of the previous trading day or the most recent available reference date and are subject to change without notice.',
  },
  {
    type: 'p',
    text: 'Actual values realised on any transaction may differ materially from the indicative values shown on this website due to market movements between the time of viewing and the time of execution, minimum lot sizes, settlement conventions, the holding period of the investment, transaction charges, taxes, and individual circumstances. Always verify pricing, eligibility, and other commercial terms with the relevant principal broker, issuer, or asset management company before transacting.',
  },

  { type: 'h2', text: 'Past Performance Disclosure' },
  {
    type: 'p',
    text: 'Where the website displays historical returns of mutual funds, indices, or other investment vehicles, such returns are presented as a record of past performance and are not, in any way, a guarantee, indication, or representation of future performance. Past performance does not predict future results. Future returns may differ materially from those shown.',
  },

  { type: 'h2', text: 'Market Risk Disclosure' },
  {
    type: 'p',
    text: 'Investments in securities market are subject to market risks. Read all the related documents carefully before investing.',
  },
  {
    type: 'p',
    text: 'Mutual fund investments are subject to market risks. Read all scheme-related documents carefully. Past performance of any scheme is not indicative of its future performance. Net asset values of mutual fund units can fluctuate based on movements in the underlying securities and other factors affecting capital markets.',
  },

  { type: 'h2', text: 'Credit Risk Disclosure' },
  {
    type: 'p',
    text: 'Corporate bonds, non-convertible debentures, and similar fixed-income instruments are subject to credit risk, namely the risk that the issuer may not be able to make timely payment of interest or principal. Credit ratings published by SEBI-registered rating agencies represent the opinion of the rating agency as of the rating date and are not guarantees of the issuer\'s ability to pay. Ratings can be revised, including downgraded sharply and at short notice, as the issuer\'s circumstances change.',
  },

  { type: 'h2', text: 'Liquidity Risk Disclosure' },
  {
    type: 'p',
    text: 'While the bonds featured on this website are listed on the National Stock Exchange of India or BSE Limited, or both, secondary-market liquidity for individual issues may be limited. Trading volumes can be sporadic, bid-ask spreads can be wide, and you may not be able to exit a position at a price close to the indicative quote shown on the website. If liquidity before maturity is a critical requirement for you, please raise this in your enquiry so that it can be factored into the recommendation.',
  },

  { type: 'h2', text: 'DICGC Insurance — Bank FDs Only' },
  {
    type: 'p',
    text: 'Bank fixed deposits are typically insured by the Deposit Insurance and Credit Guarantee Corporation ("DICGC"), a wholly-owned subsidiary of the Reserve Bank of India, up to a maximum of Rupees Five Lakh per depositor per bank, covering principal and interest taken together. Corporate bonds, non-convertible debentures, fixed-income mutual funds, and other capital-market instruments featured on this website are NOT covered by DICGC or any equivalent statutory deposit insurance scheme.',
  },

  { type: 'h2', text: 'Tax Disclosure' },
  {
    type: 'p',
    text: 'Tax treatment of any investment depends on individual circumstances, the prevailing tax law, and the holding period and structure of the transaction. Tax laws change from time to time. Examples and computations shown on this website (including those produced by any calculators) are illustrative only and are not, and shall not be construed as, tax advice. You should consult a qualified chartered accountant or other tax adviser before making allocation decisions on the basis of expected post-tax outcomes.',
  },

  { type: 'h2', text: 'Principal Broker Relationship and Conflict of Interest' },
  {
    type: 'p',
    text: 'Satyakii acts as a registered sub-broker of {{compliance.prudentCorporate.legalName}} (SEBI Registration: {{compliance.prudentCorporate.sebiRegistrationNumber}}) and as a referral partner for {{compliance.smcGlobal.legalName}} (SEBI Registration: {{compliance.smcGlobal.sebiRegistrationNumber}}) and {{compliance.kediaCapital.legalName}} (SEBI Registration: {{compliance.kediaCapital.sebiRegistrationNumber}}). Satyakii does not hold client money or securities; settlement is carried out by the relevant principal broker. Satyakii may earn sub-brokerage, brokerage, referral fees, or other consideration in connection with transactions or enquiries made through this website. This financial relationship may influence which products are featured, the prominence with which they are featured, and the manner in which they are presented.',
  },
  {
    type: 'p',
    text: 'We endeavour to mitigate this conflict by clearly marking all rates and yields as indicative, by showing applicable risks alongside each product, by avoiding language that implies a guarantee, and by routing every enquiry through a verified consent flow with separate consents for contact, marketing, and WhatsApp communications.',
  },

  { type: 'h2', text: 'No Solicitation in Restricted Jurisdictions' },
  {
    type: 'p',
    text: 'The information on this website is intended for persons resident in India or otherwise lawfully accessing it from a jurisdiction in which its publication is permitted. Nothing on this website constitutes an offer or solicitation to buy or sell any security in any jurisdiction in which such an offer or solicitation is not authorised, or to any person to whom it is unlawful to make such an offer or solicitation.',
  },

  { type: 'h2', text: 'Accuracy of Information' },
  {
    type: 'p',
    text: 'While Satyakii takes reasonable care to ensure that information published on this website is accurate and up to date at the time of publication, the information is sourced from issuers, asset management companies, rating agencies, our principal brokers, and other third parties, and is subject to change without notice. Satyakii does not warrant the accuracy, completeness, timeliness, or fitness for any particular purpose of any information published on this website.',
  },

  { type: 'h2', text: 'Limitation of Liability' },
  {
    type: 'p',
    text: 'To the maximum extent permitted by applicable law, Satyakii, its partners, employees, agents, and affiliates shall not be liable for any loss or damage, whether direct, indirect, incidental, consequential, exemplary, or punitive, arising out of or in connection with: (a) the use of, or reliance on, any information published on this website; (b) any inaccuracy, error, omission, or delay in any information; or (c) any unavailability or interruption of the website. Please also refer to the corresponding section of our Terms of Use.',
  },

  { type: 'h2', text: 'External Links' },
  {
    type: 'p',
    text: 'This website may contain links to third-party websites operated by parties other than Satyakii, including our principal brokers, asset management companies, regulators, and rating agencies. Such links are provided for convenience only. Satyakii does not endorse, control, or assume responsibility for the content, policies, or practices of any third-party website. Your interaction with any third-party website is governed by the terms and privacy policies of that website.',
  },

  { type: 'h2', text: 'Use of Calculators and Tools' },
  {
    type: 'p',
    text: 'Calculators and other interactive tools published on this website (including the Yield to Maturity calculator and the FD-vs-Bond comparison calculator) are illustrative only. They use simplifying assumptions about cashflow timing, day-count conventions, reinvestment, and tax treatment. Their outputs are indicative and should not be treated as a substitute for professional advice, official issuer documentation, or the final commercial terms communicated by the principal broker at the time of transaction.',
  },

  { type: 'h2', text: 'Reservation of Rights' },
  {
    type: 'p',
    text: 'Satyakii reserves the right to amend, update, withdraw, or supplement any information published on this website at any time without prior notice. Satyakii also reserves the right to amend these Disclaimers from time to time. The version published on this page from time to time supersedes all earlier versions.',
  },

  ...grievanceFooter(),
]

/* ───────────────────────────── Cookie Policy ───────────────────────────── */

const cookieNodes: LegalNode[] = [
  {
    type: 'p',
    text: 'This Cookie Policy explains what cookies are, which cookies are used on the website operated by Satyakii Finadvisors LLP ("Satyakii", "we", "our", "us"), the purposes for which they are used, and how you can control them. This Cookie Policy forms part of, and should be read together with, our Privacy Policy.',
  },

  { type: 'h2', text: 'What Are Cookies?' },
  {
    type: 'p',
    text: 'A cookie is a small text file that a website places on your device (computer, smartphone, or tablet) when you visit it. Cookies are widely used to enable websites to function, to remember your preferences between visits, to keep you signed in to authenticated areas, and (with your consent) to understand how the website is used so that it can be improved. Similar technologies — such as local storage objects, session storage objects, and pixel tags — operate in a comparable manner and are addressed together with cookies in this policy.',
  },

  { type: 'h2', text: 'Categories of Cookies We Use' },
  {
    type: 'p',
    text: 'We classify the cookies and similar technologies used on this website into the categories set out below. Within each category, the most important individual cookies are listed, together with their purpose and approximate retention period.',
  },

  { type: 'h3', text: 'Strictly necessary cookies (no consent required)' },
  {
    type: 'p',
    text: 'These cookies are necessary for the website to function and cannot be switched off in our systems. They are usually set in response to actions made by you, such as setting your privacy preferences, logging in to an authenticated area, or filling in forms. You can configure your browser to block these cookies, but parts of the website will not then work.',
  },
  {
    type: 'p',
    text: 'cookie-consent-v1 — stores your cookie consent preference (accepted, rejected, or category-level) so that we do not have to ask you again on every page. Retention: up to one year from your most recent visit.',
  },
  {
    type: 'p',
    text: 'Payload session cookie — set only when you log in to the administrative area at the /admin path. Used to maintain your authenticated session and is automatically removed when you log out. Public visitors do not receive this cookie.',
  },

  {
    type: 'h3',
    text: 'Functional cookies and local storage (used regardless of analytics consent)',
  },
  {
    type: 'p',
    text: 'These technologies remember preferences that make the website more pleasant to use but are not strictly required for it to function. They do not identify you individually.',
  },
  {
    type: 'p',
    text: 'compare-list — a local-storage entry on your device that remembers which bonds or mutual funds you have added to the compare tray, so that the selection persists across pages within the same browser. Retention: until you clear it via the compare bar or your browser settings.',
  },

  { type: 'h3', text: 'Analytics cookies (consent required)' },
  {
    type: 'p',
    text: 'These cookies allow us to count visits and traffic sources so that we can measure and improve the performance of the website. They help us understand which pages are most and least popular and see how visitors move around the site. All information these cookies collect is aggregated and processed in a manner that does not directly identify individual visitors.',
  },
  {
    type: 'p',
    text: 'Google Analytics 4 cookies (_ga, _ga_*) — set by our analytics provider when you give consent through our cookie banner. Used to distinguish unique users and aggregate session data. Retention: up to two years from your most recent visit. If you decline analytics consent, these cookies are not set, and existing analytics cookies are not used.',
  },

  { type: 'h3', text: 'Advertising cookies' },
  {
    type: 'p',
    text: 'We do not, at present, use advertising cookies or any cross-site tracking technologies on this website. If we introduce advertising cookies in future, separate, granular consent will be obtained before any such cookie is set.',
  },

  { type: 'h2', text: 'How We Obtain Your Consent' },
  {
    type: 'p',
    text: 'On your first visit to the website, a cookie consent banner is shown. The banner offers you three explicit choices: accept all categories, reject all categories other than strictly necessary, or open a settings panel where you can grant or refuse consent on a per-category basis. Your selection is stored in the cookie-consent-v1 cookie and remembered for up to one year, after which you will be asked again.',
  },
  {
    type: 'p',
    text: 'Strictly necessary cookies are set in all cases because the website cannot function without them; the law does not require consent for this category. All other categories are set only with your explicit, prior consent.',
  },

  { type: 'h2', text: 'How to Withdraw Consent' },
  {
    type: 'p',
    text: 'You may withdraw consent at any time by clicking the "Cookie settings" link in the footer of the website, which reopens the consent banner. You may also clear or block cookies using your browser settings, in which case categories that depend on cookies (other than strictly necessary) will be disabled until you grant consent again.',
  },

  { type: 'h2', text: 'Third-Party Cookies' },
  {
    type: 'p',
    text: 'Where third-party cookies are set on this website with your consent, they are subject to the privacy policies of the relevant third parties as well as to our own Privacy Policy. The principal third-party cookie used is provided by Google Analytics 4, which is operated by Google LLC; you may consult Google\'s privacy and cookie policies on the Google website for further information about how Google processes data.',
  },

  { type: 'h2', text: 'Retention' },
  {
    type: 'p',
    text: 'Retention periods of individual cookies are set out in the description of each cookie above. Persistent cookies are retained for the periods indicated; session cookies are deleted automatically when you close your browser. Where a cookie has a retention period of more than one year, we will ask you to refresh your consent at the end of that period.',
  },

  { type: 'h2', text: 'Updates to this Cookie Policy' },
  {
    type: 'p',
    text: 'We may revise this Cookie Policy from time to time to reflect changes in the cookies we use, the third-party services we engage, or the law. Material changes will be highlighted on the website and, where appropriate, will trigger a fresh consent request through the cookie banner.',
  },

  ...grievanceFooter(),
]

/* ──────────────────────────── Grievance Redressal ──────────────────────────── */

const grievanceNodes: LegalNode[] = [
  {
    type: 'p',
    text: 'This Grievance Redressal page sets out the procedure by which you may raise complaints or grievances with Satyakii Finadvisors LLP ("Satyakii", "we", "our", "us") in respect of data privacy matters, service quality, conduct, or any other matter relating to your use of this website or any service offered through it.',
  },

  { type: 'h2', text: 'Purpose' },
  {
    type: 'p',
    text: 'Satyakii is committed to addressing your concerns in a fair, timely, and transparent manner. The mechanism described below is designed to ensure that every grievance is acknowledged, reviewed by an authorised officer, and substantively resolved within the timelines committed.',
  },

  { type: 'h2', text: 'Grievance Officer Designation' },
  {
    type: 'p',
    text: 'In accordance with the Digital Personal Data Protection Act, 2023, the Information Technology (Reasonable security practices and procedures and sensitive personal data or information) Rules, 2011, and applicable SEBI circulars governing sub-brokers, authorised persons, and referral partners, Satyakii has designated a Grievance Officer to receive and address grievances. The Grievance Officer\'s authority extends to grievances concerning data privacy, the operation of the website, the conduct of personnel, and the services facilitated through this website.',
  },

  { type: 'h2', text: 'Grievance Officer Contact' },
  { type: 'p', text: 'Name: {{compliance.grievanceOfficer.name}}' },
  {
    type: 'p',
    text: 'Designation: {{compliance.grievanceOfficer.designation}}',
  },
  { type: 'p', text: 'Email: {{compliance.grievanceOfficer.email}}' },
  { type: 'p', text: 'Telephone: {{compliance.grievanceOfficer.phone}}' },
  {
    type: 'p',
    text: 'Postal address: {{compliance.registeredAddress}}',
  },
  {
    type: 'p',
    text: 'Working hours: {{compliance.grievanceOfficer.workingHours}}',
  },

  { type: 'h2', text: 'Response Timeline' },
  {
    type: 'p',
    text: 'We will acknowledge receipt of your grievance within {{compliance.grievanceOfficer.acknowledgementTimelineDays}} working days of receipt. We will provide a substantive response, including the outcome of our review and, where applicable, any remedial steps taken, within {{compliance.grievanceOfficer.responseTimelineDays}} working days of receipt. Where the matter is complex and requires longer to resolve, we will keep you informed of progress at reasonable intervals.',
  },

  { type: 'h2', text: 'Categories of Grievances Handled' },
  {
    type: 'p',
    text: 'The Grievance Officer is authorised to receive and act upon grievances in respect of any of the following categories: data privacy and the processing of personal data; service quality of the website or its features; conduct of Satyakii personnel; suspected fraud, impersonation, or unauthorised use of personal data; technical issues affecting access or functionality; and any other matter relating to your interaction with the website.',
  },

  { type: 'h2', text: 'Information to Provide When Raising a Grievance' },
  {
    type: 'p',
    text: 'To enable us to address your grievance efficiently, please include the following in your communication: your full name and preferred contact details; a clear description of the matter, including the date, time, and approximate URL where the issue arose; the category of grievance (as listed above) to the extent you can identify it; copies of any supporting documents, screenshots, or correspondence; and the outcome you are seeking, where applicable. We may, where necessary to act on the grievance, request additional information after receipt.',
  },

  { type: 'h2', text: 'Escalation Mechanism' },
  {
    type: 'p',
    text: 'If your grievance is not resolved to your satisfaction within the timelines committed above, or you wish to escalate the matter further, the following escalation paths are available depending on the nature of the grievance.',
  },
  { type: 'h3', text: 'Data privacy escalation' },
  {
    type: 'p',
    text: 'You may approach the Data Protection Board of India to be constituted under the Digital Personal Data Protection Act, 2023. As of the date of this policy, the Board is in the process of being operationalised; details of the Board\'s contact and complaint-filing procedure will be published by the Government of India on official channels.',
  },
  { type: 'h3', text: 'Securities-related escalation' },
  {
    type: 'p',
    text: 'For grievances connected to securities or transactions executed through our principal brokers, you may file a complaint through the SEBI Complaints Redressal System ("SCORES") available at https://scores.sebi.gov.in. Grievances against our principal brokers should additionally be raised directly with them in the first instance.',
  },
  { type: 'h3', text: 'Consumer matters' },
  {
    type: 'p',
    text: 'For matters relating to deficient services, you may approach the appropriate Consumer Forum or other regulatory authority having jurisdiction over the subject matter of your grievance.',
  },

  { type: 'h2', text: 'Online Dispute Resolution' },
  {
    type: 'p',
    text: 'Where the nature of a grievance permits and where applicable rules so require, Satyakii will participate in online dispute resolution platforms designated by the relevant authority. Details of any such designated platform will be published on this page from time to time.',
  },

  { type: 'h2', text: 'Confidentiality' },
  {
    type: 'p',
    text: 'Grievances will be handled in confidence. Personal data submitted as part of a grievance will be processed only for the purpose of addressing that grievance, complying with regulatory recordkeeping obligations, and (where necessary) escalation to a competent authority.',
  },

  { type: 'h2', text: 'No Retaliation' },
  {
    type: 'p',
    text: 'Satyakii will not retaliate against any person who, in good faith, raises a grievance through this channel. Suspending, terminating, or otherwise prejudicing the service relationship of a person solely on the ground that the person has raised a grievance is contrary to our internal conduct standards.',
  },

  ...grievanceFooter(),
]

/* ──────────────────────────── Exported pages ──────────────────────────── */

export const LEGAL_PAGES: LegalPageDef[] = [
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    metaTitle: 'Privacy Policy | Satyakii Finadvisors',
    metaDescription:
      'How Satyakii Finadvisors LLP collects, uses, and protects personal data, in accordance with the DPDP Act 2023 and applicable Indian law.',
    adminNote: ADMIN_NOTE,
    nodes: privacyNodes,
  },
  {
    slug: 'terms',
    title: 'Terms of Use',
    metaTitle: 'Terms of Use | Satyakii Finadvisors',
    metaDescription:
      'Terms governing your access to and use of the Satyakii Finadvisors LLP information and lead-generation website.',
    adminNote: ADMIN_NOTE,
    nodes: termsNodes,
  },
  {
    slug: 'disclaimers',
    title: 'Disclaimers',
    metaTitle: 'Disclaimers | Satyakii Finadvisors',
    metaDescription:
      'Important disclaimers regarding the indicative nature of all prices, yields, and other information published on the Satyakii Finadvisors LLP website.',
    adminNote: ADMIN_NOTE,
    nodes: disclaimerNodes,
  },
  {
    slug: 'cookie-policy',
    title: 'Cookie Policy',
    metaTitle: 'Cookie Policy | Satyakii Finadvisors',
    metaDescription:
      'Categories of cookies used on the Satyakii Finadvisors LLP website, their purposes, retention periods, and how to control them.',
    adminNote: ADMIN_NOTE,
    nodes: cookieNodes,
  },
  {
    slug: 'grievance-redressal',
    title: 'Grievance Redressal',
    metaTitle: 'Grievance Redressal | Satyakii Finadvisors',
    metaDescription:
      'How to raise a complaint or grievance with Satyakii Finadvisors LLP, response timelines, and escalation paths under the DPDP Act 2023 and SEBI rules.',
    adminNote: ADMIN_NOTE,
    nodes: grievanceNodes,
  },
]
