import { organization as org } from '@/config/organization'
import { A, Contact, DocPage, H, UL, operator } from '@/components/Legal'

export default function Terms() {
  return (
    <DocPage title="Terms and conditions" updated={org.legalUpdated}
      intro={`These terms govern your use of ${org.name || 'this website'} and your purchase of tickets. Please read them before you create an account or pay.`}>

      <H>1. Who we are and what you agree to</H>
      <p>This website is operated by {operator} (“we”, “us”). By creating an account, buying a ticket or otherwise using the site you agree to these terms and to our <A to="/data-usage">Data usage policy</A>. If you do not agree, do not use the site. To learn how the project works, see <A to="/about">About</A>.</p>

      <H>2. Eligibility and local law</H>
      <UL>
        <li>You must be at least 18 years old, or the age of majority where you live if that is higher.</li>
        <li>Lotteries, raffles, games of chance and cryptocurrency are regulated differently around the world. <b>You are solely responsible for checking that taking part is legal where you live</b> and for complying with those laws.</li>
        <li>Do not use the site if participation is prohibited for you. We may refuse service, or cancel an account, where we believe participation is not lawful.</li>
      </UL>

      <H>3. Your account</H>
      <UL>
        <li>You need an account to buy tickets so they can be credited to you. You must give a working email address and confirm it with the code we send.</li>
        <li>Keep your password secret. You are responsible for activity on your account. Tell us promptly if you think it has been used without permission.</li>
        <li>One person, one account. Information you give us must be accurate.</li>
      </UL>

      <H>4. Tickets</H>
      <UL>
        <li>The price per ticket is the price shown at checkout (currently shown in US dollars). You can buy up to the per-order maximum shown at checkout.</li>
        <li>Each ticket is recorded as its own entry and credited to your account only after we detect your payment as complete. Your ticket count and purchase history are shown in <b>My account</b>.</li>
        <li><b>Buying a ticket does not guarantee a prize, a return, or any financial gain.</b> You may receive nothing in return for your payment. Do not spend money you cannot afford to lose.</li>
        <li>Any draw, prize, date and eligibility rules will be announced by us on the site (for example in the countdown banner) or by notification or email. We may change the schedule or rules of future events before they take place, and we will announce changes the same way.</li>
        <li>We may halt ticket sales at any time and for any reason, for example for maintenance, a legal concern or a technical fault. Orders created before a halt can still be paid and are fulfilled.</li>
      </UL>

      <H>5. Paying with cryptocurrency</H>
      <UL>
        <li>We accept only the cryptocurrencies listed at checkout. Each order gets its own unique payment address. Do not reuse an address from an earlier order.</li>
        <li>The dollar price is converted to a coin amount using an exchange rate fixed when you create the order. The order page shows the amount, the address, the network and the time until which the offer is valid.</li>
        <li><b>Send exactly the stated coin, on the stated network, in a single transaction, before the order expires.</b> Funds sent in a different coin, on a different network, to a wrong address, or after the order has expired may be lost permanently. We cannot reverse blockchain transactions or recover funds sent incorrectly.</li>
        <li>You pay all network fees and any fees charged by your wallet or exchange. Withdrawals from an exchange can take longer than the offer is valid, so we recommend paying from a wallet you control.</li>
        <li>If you send less than the amount due, send late, or send more than required, the order may not complete automatically. Contact support with your order number and transaction details and we will review it. Resolving such cases is at our reasonable discretion.</li>
        <li>Cryptocurrency prices are volatile. The value of what you send can change between the moment you pay and the moment you read this.</li>
      </UL>

      <H>6. Refunds</H>
      <p>Because crypto payments are irreversible, completed purchases are final. We will make a refund, or credit the affected tickets, where a mistake on our side caused you to pay without receiving what you paid for, or where the law requires it. Any refund is sent in the same coin you used, at the amount we received, to an address you give us, less network fees.</p>

      <H>7. Acceptable use</H>
      <p>You agree not to:</p>
      <UL>
        <li>use the site for anything unlawful, or to launder money or pay with funds you are not entitled to use;</li>
        <li>create multiple accounts to get around limits or rules, or use someone else’s account;</li>
        <li>attack, probe or overload the site, scrape it at a harmful rate, or try to bypass its security or payment checks;</li>
        <li>upload a profile photo that is unlawful, infringing or abusive, or send abusive messages through support.</li>
      </UL>

      <H>8. Notifications and email</H>
      <p>We send you service messages by email and in-app notification: verification and password codes, purchase receipts, and announcements about the project. You cannot opt out of the messages needed to run your account.</p>

      <H>9. Suspension and closing accounts</H>
      <p>We may suspend or close an account that breaks these terms or that we reasonably believe is involved in fraud or unlawful activity. You may ask us to close your account at any time through support. Tickets already credited may be void on closure only where the closure is for breach of these terms.</p>

      <H>10. Taxes</H>
      <p>You are responsible for any taxes that arise from your purchases, from cryptocurrency transactions, or from anything you may receive. We do not give tax advice.</p>

      <H>11. Disclaimers and limits of liability</H>
      <UL>
        <li>The site is provided “as is” and “as available”. We do not promise it will be uninterrupted or error-free. Payment detection depends on third-party blockchain services and can be delayed.</li>
        <li>To the maximum extent permitted by law, we are not liable for indirect or consequential loss, loss of profit, loss of crypto sent incorrectly, or losses caused by blockchain networks, wallets, exchanges or other third parties.</li>
        <li>To the maximum extent permitted by law, our total liability to you for any claim relating to the site is limited to the amount you paid us for the tickets the claim relates to.</li>
        <li>Nothing in these terms limits liability that cannot be limited by law, and nothing removes consumer rights you have under the law where you live.</li>
      </UL>

      <H>12. Changes to these terms</H>
      <p>We may update these terms. The date at the top shows the latest version. If we make a significant change we will tell you on the site or by email. Using the site after a change means you accept the new terms. Orders already paid are governed by the terms in force when you paid.</p>

      <H>13. Governing law</H>
      <p>These terms are governed by the laws of {org.jurisdiction || 'the jurisdiction in which the operator is established'}, without regard to conflict-of-law rules, except where mandatory consumer law where you live says otherwise.</p>

      <H>14. Contact</H>
      <p>Questions about these terms? Contact us <Contact />.</p>
    </DocPage>
  )
}
