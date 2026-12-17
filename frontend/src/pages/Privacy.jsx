import { organization as org } from '@/config/organization'
import { A, Contact, DocPage, H, UL, operator } from '@/components/Legal'

export default function Privacy() {
  return (
    <DocPage title="Data usage policy" updated={org.legalUpdated}
      intro="This page explains what personal data we collect when you use the site, why, who else can see it, and what choices you have.">

      <H>In short</H>
      <UL>
        <li>We collect what we need to run your account and credit your tickets: your email, your purchases and the messages you send us.</li>
        <li>We never ask for, and never store, your wallet’s private keys or seed phrase. We only create payment addresses for you to pay.</li>
        <li>We do not sell your data and we do not run advertising trackers on the site.</li>
        <li>Blockchain payments are public and permanent. We cannot erase them.</li>
      </UL>
      <p>{operator} is responsible for your data (the “controller”). Contact details are at the end of this page.</p>

      <H>1. What we collect</H>
      <UL>
        <li><b>Account data:</b> your email address, a one-way hash of your password (we cannot read your password), whether the email is verified, your account status, and when you registered and last signed in.</li>
        <li><b>Profile photo (optional):</b> an image you upload. It is stored on our server and shown as your avatar. It is reachable by its web address, so anyone who has the exact link can open it. Do not upload a picture you want kept private.</li>
        <li><b>Orders and tickets:</b> for each purchase, the quantity, the dollar amount, the coin and network you chose, the exchange rate used, the unique payment address we generated for that order, the amount quoted, a reference to the payment we detected, and the order’s dates and status. Each ticket is stored as a separate record linked to your account.</li>
        <li><b>Codes:</b> short-lived verification and password-reset codes, stored only as a hash. They expire after a few minutes and can be tried a limited number of times.</li>
        <li><b>Support and notifications:</b> the issues and replies you send through Support, the notifications we send you and whether you have read them. The emails we send are logged only as a summary (subject, audience and delivery counts).</li>
        <li><b>Technical data:</b> to keep you signed in, your browser stores a sign-in token in its local storage; it is removed when you sign out or it expires. Our web server or hosting provider may also keep standard technical logs, such as IP address, browser type and request time, for security and troubleshooting.</li>
      </UL>
      <p>We do not collect payment-card or bank details, government ID numbers, or precise location.</p>

      <H>2. How we use it</H>
      <UL>
        <li>To create and secure your account, verify your email and reset your password.</li>
        <li>To generate payment addresses, detect your payments, credit your tickets and email you a receipt.</li>
        <li>To show your balance of tickets and your purchase history.</li>
        <li>To answer support requests and send you announcements about the project, including the event countdown and results.</li>
        <li>To prevent fraud and abuse, keep the site secure, keep accounting records, and meet legal obligations.</li>
        <li>For overall figures such as total funds raised and tickets sold, which are shown publicly only as aggregate totals, never with your identity.</li>
      </UL>
      <p>Where the law asks for a legal basis, we rely on: performing our contract with you (running your account and orders), our legitimate interest in running and securing the service, and compliance with legal obligations.</p>

      <H>3. Who can see your data</H>
      <UL>
        <li><b>Administrators</b> of the site can see accounts, orders and support messages, and can suspend accounts or mark orders paid. They use this to operate the service.</li>
        <li><b>Email delivery:</b> messages are sent through an SMTP email provider (Gmail), which therefore processes your email address and the message content.</li>
        <li><b>Price and payment services:</b> we ask an exchange-rate service for coin prices, and blockchain data providers or nodes (for example public block explorers and node providers) whether a payment address has received funds. They receive payment addresses, not your email or name.</li>
        <li><b>Public blockchains:</b> when you pay, the transaction and your sending address become public on the blockchain, forever, and anyone can see them. Whether the sending address can be linked to you depends on your wallet and how you obtained the coins.</li>
        <li><b>Authorities and advisers:</b> we may disclose data if required by law or a valid legal request, or to protect our rights, our users or the public, and to professional advisers under confidentiality.</li>
      </UL>
      <p>We do not sell your personal data or share it for advertising.</p>

      <H>4. How long we keep it</H>
      <UL>
        <li>Account, order and ticket records are kept while your account is open and afterwards for as long as needed for accounting, tax, dispute and legal purposes.</li>
        <li>Verification and reset codes expire within minutes and are not reusable.</li>
        <li>Support issues and notifications are kept for as long as your account exists, so we can refer back to them.</li>
        <li>Data on public blockchains cannot be removed by us or anyone else.</li>
      </UL>

      <H>5. Your choices and rights</H>
      <p>Depending on where you live, you may have the right to access the data we hold about you, correct it, delete it, restrict or object to its use, receive a copy, and complain to your data protection authority. You can remove your profile photo yourself under <A to="/account">My account</A>. For anything else, contact us <Contact />. We may ask you to confirm your identity first. We may keep what the law or legitimate record-keeping requires, for example order and ticket records, and we cannot change blockchain data.</p>

      <H>6. Security</H>
      <p>Passwords and codes are stored hashed. Sign-in uses expiring tokens. The server only holds public keys for generating payment addresses, so it cannot spend the funds you send. No system is perfectly secure, so please use a strong, unique password and sign out on shared devices.</p>

      <H>7. International transfers</H>
      <p>Our service providers may process data in countries other than your own. Where required, we rely on appropriate safeguards for those transfers.</p>

      <H>8. Children</H>
      <p>The site is for adults only. We do not knowingly collect data from anyone under 18. If you believe a minor has registered, contact us and we will close the account.</p>

      <H>9. Changes</H>
      <p>We may update this policy. The date at the top shows the latest version, and we will notify you of significant changes on the site or by email. Our <A to="/terms">Terms and conditions</A> also apply to your use of the site.</p>

      <H>10. Contact</H>
      <p>Privacy questions or requests: contact us <Contact />.</p>
    </DocPage>
  )
}
