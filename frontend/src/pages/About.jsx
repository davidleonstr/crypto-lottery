import { Link } from 'react-router-dom'
import { Coins, KeyRound, Mail, Ticket, UserPlus, Timer } from 'lucide-react'
import { organization as org } from '@/config/organization'
import { A, DocPage, H, UL } from '@/components/Legal'
import { Button, Card } from '@/components/ui'

const steps = [
  { Icon: UserPlus, title: 'Create an account', text: 'Sign up with your email and confirm it with the 6-digit code we send you. Your tickets are credited to this account.' },
  { Icon: Ticket, title: 'Choose how many tickets', text: 'Each ticket costs a fixed price in US dollars (shown at checkout). Buy one or many in a single order.' },
  { Icon: Coins, title: 'Pick a cryptocurrency', text: 'Choose from the coins and networks offered. The price is locked in at the moment you create the order.' },
  { Icon: KeyRound, title: 'Send the payment', text: 'You get a unique address and exact amount for your order, with a QR code. Send it in one transaction before the offer expires.' },
  { Icon: Mail, title: 'Get your tickets', text: 'The page watches the blockchain and updates by itself. Once the payment is confirmed, your tickets are credited and a receipt is emailed to you.' },
]

export default function About() {
  return (
    <DocPage title={`About ${org.name || 'the project'}`}
      intro={`${org.tagline ? `${org.tagline}. ` : ''}${org.name || 'This site'} is a ticket platform where participation is bought entirely with cryptocurrency.`}>

      <H>What it is</H>
      <p>{org.name || 'This project'} sells tickets for {org.mission ? <>an opportunity that the project describes as: “{org.mission}”</> : 'its events'}. Every ticket is priced at a fixed amount in US dollars and is paid for in crypto, so people can take part from anywhere without a bank or card.</p>
      <p>There is no card processor in the middle. You pay the address we show you, and the system detects the transaction on the blockchain and credits your account automatically.</p>

      <H>How it works</H>
      <div className="grid grid-cols-1 gap-3">
        {steps.map(({ Icon, title, text }, i) => (
          <Card key={title} className="p-4 flex gap-4 items-start">
            <span className="shrink-0 w-9 h-9 inline-flex items-center justify-center bg-primary-soft text-primary"><Icon size={18} /></span>
            <div className="min-w-0"><h3 className="font-medium">{i + 1}. {title}</h3><p className="text-sm text-muted">{text}</p></div>
          </Card>
        ))}
      </div>

      <H>What you can pay with</H>
      <p>Bitcoin, Monero, Ethereum and other EVM-chain coins, Litecoin, Dogecoin, Bitcoin Cash, Dash, Zcash (transparent), Tron, and stablecoins such as USDT and USDC on several networks. Only the coins that are currently enabled appear at checkout. Always send the exact coin on the exact network shown, because funds sent on the wrong network cannot be recovered.</p>

      <H>Tickets and transparency</H>
      <UL>
        <li>Every ticket is stored as its own record, even in a bulk purchase, and is tied to your account.</li>
        <li>Your account page shows your ticket count and your full purchase history.</li>
        <li>The home page shows the total funds raised and the number of tickets sold. These totals are updated as payments are confirmed.</li>
        <li>An <Timer size={14} className="inline -mt-0.5" /> event countdown at the top of the site shows the date of the next announcement. News about the project arrives as in-app notifications (the bell icon) and by email.</li>
      </UL>

      <H>Safety by design</H>
      <UL>
        <li>The server holds only <b>public</b> keys, which can create payment addresses but cannot spend funds. Your payment is never routed through a card processor.</li>
        <li>Each order has its own address, so a payment can be matched to exactly one order.</li>
        <li>Passwords and sign-in codes are stored hashed, and email addresses are verified before an account can be used.</li>
        <li>If a payment is short, late or sent to an expired order, our team reviews it through <A to="/support">Support</A> and can resolve it by hand.</li>
      </UL>

      <H>Please play responsibly</H>
      <p>Tickets are a chance, not a promise. You may get nothing back, so only spend what you can afford to lose, and make sure taking part is legal where you live. The full rules are in the <A to="/terms">Terms and conditions</A>, and the way we handle your information is in the <A to="/data-usage">Data usage policy</A>.</p>

      <div className="pt-2 flex flex-wrap gap-3">
        <Link to="/checkout"><Button>Buy tickets</Button></Link>
        <Link to="/register"><Button variant="secondary">Create an account</Button></Link>
      </div>
    </DocPage>
  )
}
