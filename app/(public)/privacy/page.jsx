import CookieChoice from "@/components/CookieChoice"
import PolicyPage from "@/components/PolicyPage"

export const metadata = { title: 'Privacy policy - Yetiwize', description: 'What Yetiwize and its stores know about you, and why.' }

export default function Privacy() {
    return (
        <PolicyPage
            title="Privacy policy"
            updated="December 26, 2026"
            intro="Yetiwize is a marketplace: independent stores sell here, and we run the website. This page says which personal data we keep, what it is for and who sees it."
            sections={[
                ['What we keep', [
                    'Your account: name, email address, mobile number and whether it has WhatsApp, an optional picture, and your password in a form that cannot be read back.',
                    'Delivery addresses you save, with the name and phone number for each.',
                    'Your orders, returns, reviews and the cart you left. If you order without an account, that is your name, email address, phone number and delivery address with the order.',
                    'If you open a store: its name, description, logo, contact details, address and, if you pick one, its place on the map.',
                    'If you pay online: the way you paid, the amount, the number the payment provider gave it and whether it was refunded. We never see your password, PIN or card.',
                    'If you run a store and write to our support: your messages and pictures.',
                    'Your email address if you sign up for a newsletter.',
                ]],
                ['Visits and storage in your browser', 'So that you find your orders again without an account, your browser keeps their numbers and a key for each. Your name, address or email address are not kept there. What you type at the checkout stays in that browser tab until you order or close it.', 'We count visits to stores and products with a random number that is kept in your browser. It does not contain your name or email address.', 'Stores can share links that count who opened them, with the same number and the time. Your browser remembers the last one of each store for 7 days. If you order there in that time, the store sees which link the order came from.', 'Your browser also remembers that you are signed in, your cart and a few choices such as closing the offer banner. We do not use advertising trackers.', 'Some stores count visits and orders with their own Google Analytics. Google is only loaded, and its cookies are only set, after you allowed it. That store and Google then see which of its pages and products you looked at and what you ordered there, without your name, email address, phone number or address. You can change your mind at the end of this page.'],
                ['Protecting accounts', 'To confirm an order we send a code by SMS to your mobile number, unless you are signed in and confirmed it before. To confirm a new account we send a code by SMS or email. We keep the codes scrambled, and delete them after a day. To stop password guessing we count sign-in attempts for a short time, by email address and internet address. Both are stored scrambled.'],
                ['Who sees your data', [
                    'A store you order from sees your name, email address, delivery address, phone number and that order, so it can deliver it. Its staff may see this too.',
                    'Reviews are public, with your name and picture.',
                    'Our administrators can see accounts, stores and orders to run and support the marketplace.',
                    'Companies that work for us, such as our hosting, email and SMS providers, process data on our behalf.',
                    'If you pay online, the payment provider you choose (eSewa, Khalti or Fonepay) gets the amount and the number of your order. Khalti also gets your name, email address and phone number.',
                    'The courier that brings your order gets your name, phone number, address, and the amount to collect.',
                    'If you open a map, it is loaded from OpenStreetMap, which then sees your internet address.',
                    'Our start page and some stores offer chat through tawk.to, and some stores through WhatsApp. What you write there also falls under the privacy policy of that service.',
                ], 'We do not sell personal data.'],
                ['How long we keep it', 'Account data stays until you ask us to delete it. Orders are kept longer where stores need them for their records or the law asks for it.'],
                ['Your choices', 'You can change your name, mobile number, picture and addresses in your account. To get a copy of your data, correct it or have your account deleted, contact us.'],
            ]}
        >
            <CookieChoice />
        </PolicyPage>
    )
}
