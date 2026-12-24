import Image from 'next/image'
import { Banknote, Check, Copy, Truck } from 'lucide-react'
import { assets } from '@/assets/assets'
import { Card, Heading, Tag } from './parts'

const Field = ({ label, children }) => (
    <div>
        <p className='text-xs text-slate-500'>{label}</p>
        <p className='mt-1 rounded-md border border-slate-200 px-2.5 py-1.5'>{children}</p>
    </div>
)
const Button = ({ children }) => <p className='rounded-md bg-green-700 py-2 text-center font-medium text-white'>{children}</p>

const AddProduct = () => (
    <Card className='w-full space-y-3'>
        <div className='flex items-center gap-3'>
            <span className='grid size-14 shrink-0 place-items-center rounded-lg bg-slate-100'><Image src={assets.speaker} alt='' className='h-11 w-auto' /></span>
            <div className='flex-1'><Field label='Name'>Speaker</Field></div>
        </div>
        <div className='grid grid-cols-2 gap-3'><Field label='Price'>$36</Field><Field label='In stock'>40</Field></div>
        <Button>Add product</Button>
    </Card>
)

const ShareLink = () => (
    <div className='w-full space-y-3'>
        <Card>
            <p className='font-medium'>Facebook page</p>
            <p className='mt-2 flex items-center justify-between gap-2 rounded-md bg-slate-100 px-2.5 py-2 text-xs'><span className='truncate'>yetiwize.com/b/your-store</span><Copy size={14} className='shrink-0 text-green-700' /></p>
        </Card>
        <Card className='ml-8 rounded-br-sm! border-green-200! bg-green-100!'>New speakers are in. Order here: <span className='text-green-800 underline'>your-store</span></Card>
    </div>
)

const Checkout = () => (
    <Card className='w-full space-y-3'>
        <p className='flex justify-between'><span>1 × Speaker</span><span>$36</span></p>
        <p className='flex justify-between border-t border-slate-200 pt-3 font-semibold'><span>Total</span><span>$36</span></p>
        <p className='flex items-center gap-2 rounded-md border border-green-600 bg-green-50 px-2.5 py-2'><Banknote size={16} className='text-green-700' /> Cash on delivery</p>
        <Button>Place order</Button>
    </Card>
)

const stages = ['Placed', 'Packed', 'Shipped', 'Delivered']
const Deliver = () => (
    <Card className='w-full'>
        <div className='flex items-center justify-between'><p className='font-medium'>Speaker</p><Tag tone='blue'>On the way</Tag></div>
        <ul className='mt-4 space-y-2.5'>
            {stages.map((stage, index) => (
                <li key={stage} className={`flex items-center gap-2.5 ${index > 2 ? 'text-slate-500' : ''}`}>
                    <span className={`grid size-5 place-items-center rounded-full ${index > 2 ? 'border-2 border-slate-300' : 'bg-green-700 text-white'}`}>{index === 2 ? <Truck size={12} /> : index < 2 && <Check size={12} strokeWidth={3} />}</span>
                    {stage}
                </li>
            ))}
        </ul>
    </Card>
)

const steps = [
    { title: 'Add your products', text: 'A photo, a price and how many you have. Pick a design and your store page is ready.', Art: AddProduct },
    { title: 'Share your link', text: 'Make a link for each place you post. You see the clicks and orders each one brings.', Art: ShareLink },
    { title: 'Get the order', text: 'Customers order by themselves, day or night, and can pay in cash on delivery.', Art: Checkout },
    { title: 'Pack and deliver', text: 'Each order shows its next step. Add the tracking number and the customer sees it.', Art: Deliver },
]

const HowItWorks = () => (
    <section id='how-it-works' className='scroll-mt-4 bg-forest py-20 sm:py-28'>
        <div className='mx-auto max-w-7xl px-6'>
            <Heading dark title='From your shelf to their door'>What happens between adding a product and a happy customer.</Heading>
            <ol className='mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-4'>
                {steps.map(({ title, text, Art }, index) => (
                    <li key={title} className='flex flex-col'>
                        <div className='grid min-h-64 place-items-center rounded-2xl bg-green-900 p-5'><Art /></div>
                        {/* The line leads to the next step when all four are in one row. */}
                        <div aria-hidden='true' className='relative mt-6 flex items-center'>
                            <span className='z-10 grid size-9 place-items-center rounded-full bg-green-300 font-semibold text-forest'>{index + 1}</span>
                            {index < 3 && <span className='absolute left-9 -right-6 border-t-2 border-dashed border-green-600 max-xl:hidden' />}
                        </div>
                        <h3 className='mt-4 text-xl font-medium text-white'>{title}</h3>
                        <p className='mt-1.5 text-green-100'>{text}</p>
                    </li>
                ))}
            </ol>
        </div>
    </section>
)

export default HowItWorks
