'use client'
import { useEffect, useState } from "react"
import Image from "next/image"
import loom from "@/assets/templates/loom.webp"
import playful from "@/assets/templates/playful.webp"
import studio from "@/assets/templates/studio.webp"
import { thumbUrl } from "@/lib/images"
import { clothStyle } from "@/lib/weave"

const bar = "rounded-sm bg-slate-200"
const Cards = ({ count, height }) => <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${count}, 1fr)` }}>{Array(count).fill('').map((_, i) => <div key={i} className={`${bar} ${height}`} />)}</div>
const shapes = {
    header: () => <div className="flex items-center gap-1"><div className="h-2.5 w-2.5 rounded-sm bg-green-500" /><div className={`${bar} h-1.5 w-8`} /></div>,
    hero: () => <div className="flex h-10 flex-col justify-center gap-1 rounded-sm bg-green-200 px-2"><div className="h-1.5 w-12 rounded-sm bg-white" /><div className="h-1 w-8 rounded-sm bg-white" /></div>,
    about: () => <div className="flex flex-col gap-1"><div className={`${bar} h-1 w-full`} /><div className={`${bar} h-1 w-2/3`} /></div>,
    offers: () => <div className="h-2 w-1/2 rounded-full bg-green-100" />,
    categories: () => <div className="flex gap-1">{[1, 2, 3, 4].map((i) => <div key={i} className={`${bar} h-2 w-4`} />)}</div>,
    featured: () => <Cards count={4} height="h-5" />,
    products: ({ density }) => density === 'dense' ? <><Cards count={6} height="h-3.5" /><Cards count={6} height="h-3.5" /></> : <Cards count={4} height="h-5" />,
    contact: () => <div className={`${bar} h-3 w-full opacity-60`} />,
    footer: () => <div className={`${bar} h-1 w-1/3`} />,
    announcement: () => <div className="-mx-2 -mt-2 h-1.5 bg-slate-700" />,
    banner: () => <div className="h-6 rounded-sm bg-green-100" />,
    'best-sellers': () => <Cards count={4} height="h-5" />,
    'new-arrivals': () => <Cards count={4} height="h-5" />,
    collection: () => <Cards count={4} height="h-5" />,
    gallery: () => <Cards count={3} height="h-6" />,
    testimonials: () => <Cards count={3} height="h-3.5" />,
    newsletter: () => <div className={`${bar} h-4 w-full opacity-60`} />,
    text: () => <div className="flex flex-col gap-1"><div className={`${bar} h-1 w-1/2`} /><div className={`${bar} h-1 w-full`} /></div>,
    image: () => <div className={`${bar} h-8 w-full`} />,
    social: () => <div className="flex gap-1">{[1, 2, 3].map((i) => <div key={i} className={`${bar} h-2 w-4`} />)}</div>,
    free: ({ place }) => place === 'header' ? <div className="flex items-center justify-between"><div className="h-2 w-8 rounded-sm bg-slate-400" /><div className={`${bar} h-1.5 w-10`} /></div>
        : place === 'footer' ? <div className="-mx-2 -mb-2 mt-auto h-3 bg-slate-300" />
            : <div className="grid h-8 grid-cols-3 gap-1"><div className="col-span-2 rounded-sm bg-green-100" /><div className="grid gap-1"><div className={bar} /><div className={bar} /></div></div>,
    'play-bar': () => <div className="-mx-2 -mt-2 h-1.5 bg-play-violet" />,
    'play-nav': () => <div className="flex items-center justify-between rounded-full bg-white px-1.5 py-1"><div className="h-1.5 w-1.5 rounded-full bg-play-yellow" /><div className="h-1.5 w-4 rounded-full bg-play-ink" /></div>,
    'play-hero': () => <div className="flex h-12 items-center justify-between rounded-lg bg-play-yellow px-2"><div className="flex flex-col gap-1"><div className="h-1.5 w-12 rounded-full bg-play-ink" /><div className="h-1.5 w-8 rounded-full bg-play-violet" /></div><div className="h-10 w-10 shrink-0 rounded-full bg-play-lilac" /></div>,
    'play-categories': () => <div className="flex justify-between">{['bg-play-peach', 'bg-play-yellow', 'bg-play-mint', 'bg-play-lilac', 'bg-play-pink', 'bg-play-mist'].map((color) => <div key={color} className={`h-4 w-4 rounded-full ${color}`} />)}</div>,
    'play-products': () => <div className="grid grid-cols-4 gap-1">{['bg-play-peach', 'bg-play-mint', 'bg-play-pink', 'bg-play-mist'].map((color) => <div key={color} className={`h-6 rounded ${color}`} />)}</div>,
    'play-promo': () => <div className="h-6 rounded-lg bg-play-lilac" />,
    'play-collections': () => <div className="grid grid-cols-2 gap-1"><div className="h-6 rounded-lg bg-play-peach" /><div className="h-6 rounded-lg bg-play-mint" /></div>,
    'loom-nav': () => <div className="-mx-2 -mt-2"><div className="h-1.5 bg-(image:--loom-weave) bg-size-[12px]" /><div className="flex justify-between px-2 pt-1"><div className="h-1.5 w-8 bg-loom-cloth" /><div className="h-1.5 w-4 bg-loom-accent" /></div></div>,
    'loom-hero': () => <div className="-mx-2 grid h-16 grid-cols-[1.2fr_1fr] bg-loom-cloth"><div className="flex flex-col justify-end gap-1 p-2"><div className="h-1.5 w-14 bg-white" /><div className="h-1.5 w-9 bg-loom-thread" /></div><div className="bg-(image:--loom-weave) bg-size-[24px] p-2"><div className="mx-auto h-full w-9 bg-loom-pale" /></div></div>,
    'loom-categories': () => <div className="-mx-2 -mt-1.5 grid grid-cols-5">{['bg-loom-accent', 'bg-loom-thread', 'bg-loom-cloth', 'bg-loom-pale', 'bg-loom-accent'].map((color, index) => <div key={index} className={`h-7 ${color}`} />)}</div>,
    'loom-products': () => <div className="grid grid-cols-4 gap-1">{[1, 2, 3, 4].map((index) => <div key={index} className="h-7 bg-loom-pale" />)}</div>,
    'loom-offer': () => <div className="-mx-2 flex h-8 items-center justify-center bg-(image:--loom-weave) bg-size-[24px]"><div className="h-4 w-16 bg-white" /></div>,
    'loom-footer': () => <div className="-mx-2 -mb-2 mt-auto h-5 bg-loom-cloth" />,
    'play-footer': () => <div className="-mx-2 -mb-2 mt-auto h-5 bg-play-ink" />,
}

// The themes in shops/: a hero of their own, and the rest in their colors.
const looks = {
    stride: { ink: 'bg-[#1d1d1f]', tones: ['bg-[#ececee]'], foot: 'bg-[#1d1d1f]' },
    blocks: { ink: 'bg-[#17171a]', tones: ['bg-[#cdf56a]', 'bg-[#92c9bf]', 'bg-[#ffe13b]', 'bg-[#ffb7cf]'], foot: 'bg-[#4f56cc]' },
    notch: { ink: 'bg-[#161618]', tones: ['bg-[#ececef]'], round: 'rounded-md', foot: 'rounded-md bg-[#ececef]' },
    bloom: { ink: 'bg-[#1a1c1a]', tones: ['bg-[#eff1ed]'], round: 'rounded-md', foot: 'bg-[#dcebd3]' },
    market: { ink: 'bg-[#14171c]', tones: ['border border-slate-200 bg-white'], round: 'rounded-xs', foot: 'bg-slate-100' },
    drop: { ink: 'bg-[#101114]', tones: ['bg-[#ececef]'], round: 'rounded-sm', foot: 'bg-[#101114]' },
    shelf: { ink: 'bg-[#1c1f3a]', tones: ['bg-[#efe7ff]', 'bg-[#fff3dc]', 'bg-[#ffe6e4]', 'bg-[#dcf5f4]'], round: 'rounded-sm', foot: 'bg-[#1e6b3a]' },
    frame: { ink: 'bg-[#141414]', tones: ['bg-[#e8e8e6]'], round: 'rounded-md', foot: 'bg-[#ff4d0a]' },
    story: { ink: 'bg-[#0f1733]', tones: ['bg-[#3d8a52]', 'bg-[#e0a52c]', 'bg-[#0c7f79]', 'bg-[#c94a24]'], round: 'rounded-sm', foot: 'bg-[#062c26]' },
    arena: { ink: 'bg-[#111214]', tones: ['bg-[#ebebed]'], foot: 'bg-[#111214]' },
    orbit: { ink: 'bg-[#0a0a0a]', tones: ['bg-[#eceeef]'], round: 'rounded-lg', foot: 'bg-[#0a0a0a]' },
    volt: { ink: 'bg-[#0b0b0c]', tones: ['bg-[#e4e4e6]'], foot: 'bg-[#0b0b0c]' },
    diya: { ink: 'bg-[#b8161f]', tones: ['bg-[#fbe9c6]', 'bg-[#f8d9d2]', 'bg-[#dcebdf]'], round: 'rounded-md', foot: 'bg-[#fdeccd]' },
    haven: { ink: 'bg-[#8f5a1c]', tones: ['bg-[#ecebe0]'], round: 'rounded-sm', foot: 'bg-[#dedccd]' },
    bazaar: { ink: 'bg-[#15201f]', tones: ['bg-[#eaeeee]'], round: 'rounded-sm', foot: 'bg-[#0a7f76]' },
}
const heroes = {
    stride: () => <><div className="h-4 w-11/12 bg-[#1d1d1f]" /><div className="grid h-10 grid-cols-3 gap-1"><div className="mt-2 bg-[#ececee]" /><div className="bg-[#ffb98f]" /><div className="mb-2 bg-[#ececee]" /></div></>,
    blocks: () => <div className="grid h-14 grid-cols-[1.3fr_.7fr_.7fr] grid-rows-2 gap-1"><div className="row-span-2 flex flex-col justify-center gap-1"><div className="h-2 w-10/12 bg-[#17171a]" /><div className="h-1.5 w-6 bg-[#ffe13b]" /></div><div className="bg-[#92c9bf]" /><div /><div className="col-span-2 bg-[#ffb7cf]" /></div>,
    notch: () => <><div className="h-2 w-1/2 rounded-sm bg-[#161618]" /><div className="grid h-11 grid-cols-[1.3fr_.7fr_1fr] gap-1"><div className="overflow-hidden rounded-md bg-[#dfe8da]"><div className="h-2 w-5 rounded-br-md bg-white" /></div><div className="rounded-md bg-[#f3d9b8]" /><div className="flex items-end justify-end overflow-hidden rounded-md bg-[#f2d3dc]"><div className="h-2 w-5 rounded-tl-md bg-white" /></div></div></>,
    bloom: () => <div className="flex h-13 items-center justify-between rounded-lg bg-[#dcebd3] px-2"><div className="flex flex-col gap-1"><div className="h-2 w-12 rounded-sm bg-[#1a1c1a]" /><div className="h-1.5 w-6 rounded-sm bg-[#1a1c1a]" /></div><div className="size-9 rounded-full bg-white" /></div>,
    market: () => <div className="grid h-13 grid-cols-[2.2fr_1fr] grid-rows-2 gap-1"><div className="row-span-2 rounded-sm bg-[#dbe4f0] p-1.5"><div className="h-1.5 w-9 bg-[#14171c]" /></div><div className="rounded-sm bg-[#ffe9d2]" /><div className="rounded-sm bg-[#dbe6ff]" /></div>,
    drop: () => <div className="-mx-2 flex h-15 items-center justify-between bg-[#24252b]"><div className="flex flex-col gap-1 pl-2"><div className="h-2 w-14 bg-white" /><div className="h-1.5 w-6 rounded-xs bg-[#1b2bff]" /></div><div className="h-full w-2/5 bg-[#e0e3ea] [clip-path:polygon(18%_0,100%_0,100%_100%,0_100%)]" /></div>,
    shelf: () => <div className="-mx-2 border-t-4 border-[#cf3a27] bg-[#fde4de]"><div className="flex h-12 items-center justify-between px-2"><div className="flex flex-col gap-1"><div className="h-2 w-14 bg-[#1c1f3a]" /><div className="h-1.5 w-7 rounded-full bg-[#cf3a27]" /></div><div className="h-10 w-10 self-end rounded-t-full bg-[#fbcabf]" /></div></div>,
    frame: () => <div className="-mx-2 -my-1 bg-[#ff4d0a] p-1.5"><div className="grid h-14 grid-cols-4 gap-0.5 rounded-md bg-[#f3f3f2] p-1">{[1, 2, 3, 4, 5, 6, 7, 8].map((index) => <div key={index} className="flex items-center justify-center rounded-xs bg-white"><div className="h-3.5 w-2.5 bg-[#cfcfcc]" /></div>)}</div></div>,
    story: () => <div className="-mx-2 flex h-15 items-center justify-between bg-[#062c26] px-2"><div className="h-6 w-4 -rotate-6 bg-[#ffd9a0]" /><div className="flex flex-col items-center gap-1"><div className="h-2.5 w-16 bg-white" /><div className="h-2.5 w-11 bg-[#3fcf9f]" /><div className="h-2 w-18 rounded-full bg-white" /></div><div className="h-6 w-4 rotate-6 bg-[#f6c4b6]" /></div>,
    arena: () => <div className="-mx-2 flex h-16 flex-col items-center justify-end gap-1 bg-linear-to-b from-[#d9dcde] to-[#111214] pb-1.5"><div className="h-2.5 w-20 bg-white" /><div className="h-1.5 w-7 rounded-full bg-white" /></div>,
    orbit: () => <><div className="mx-auto h-3 w-11/12 bg-[#0a0a0a]" /><div className="grid h-11 grid-cols-[1fr_1.6fr] gap-1"><div className="rounded-lg bg-[#eceeef]" /><div className="flex items-end justify-end rounded-lg bg-[#dfe2e4] p-1"><div className="h-2 w-6 rounded-full bg-white" /></div></div></>,
    volt: () => <div className="-mx-2"><div className="h-2 bg-[#cdf51b]" /><div className="flex h-14 flex-col justify-end gap-1 bg-[#1c1d20] px-2 pb-1"><div className="mx-auto size-6 rounded-full bg-[#8b8c90]" /><div className="h-4 bg-white" /></div></div>,
    diya: () => <div className="-mx-2 flex h-14 items-center justify-between bg-linear-to-r from-[#fdd26c] to-[#f3ac33] px-2"><div className="flex flex-col gap-1"><div className="h-2 w-14 bg-[#211a16]" /><div className="h-1.5 w-7 rounded-full bg-[#b8161f]" /></div><div className="size-11 rounded-full border-4 border-dotted border-[#fbe3a8]" /></div>,
    haven: () => <div className="grid h-13 grid-cols-[1.2fr_1fr_1fr_1fr] items-center gap-1"><div className="flex flex-col gap-1"><div className="h-1.5 w-9 bg-[#33302a]" /><div className="h-1.5 w-6 bg-[#8f5a1c]" /></div><div className="h-full rounded-t-full bg-[#ecebe0]" /><div className="h-full rounded-b-full bg-[#dfe3d3]" /><div className="h-full rounded-t-full bg-[#f0e2cf]" /></div>,
    bazaar: () => <div className="-mx-2 flex h-12 flex-col items-center justify-center gap-1.5 bg-[#16211f]"><div className="h-1.5 w-14 bg-white" /><div className="h-3 w-24 rounded-full bg-white" /></div>,
}
const parts = {
    nav: ({ ink }) => <div className="flex items-center justify-between"><div className={`h-1.5 w-7 rounded-xs ${ink}`} /><div className={`${bar} h-1 w-12`} /><div className={`h-1.5 w-3 rounded-xs ${ink}`} /></div>,
    tape: () => <div className="-mx-2 h-1.5 -rotate-1 bg-[#ff6a1f]" />,
    products: ({ tones, round = '' }) => <div className="grid grid-cols-4 gap-1">{[0, 1, 2, 3].map((index) => <div key={index} className={`h-7 ${tones[index % tones.length]} ${round}`} />)}</div>,
    feature: ({ tones, foot }) => <div className="-mx-2 grid h-7 grid-cols-2"><div className={tones[0]} /><div className={foot} /></div>,
    categories: ({ tones, round = '' }) => <div className="grid grid-cols-5 gap-1">{[0, 1, 2, 3, 4].map((index) => <div key={index} className={`h-3.5 ${tones[(index + 1) % tones.length]} ${round}`} />)}</div>,
    wall: () => <div className="grid h-8 grid-cols-[2fr_1fr_1fr] gap-1"><div className="rounded-md bg-[#dfe7f1]" /><div className="rounded-md bg-[#161618]" /><div className="rounded-md bg-[#f4e4cf]" /></div>,
    promo: () => <div className="grid h-6 grid-cols-2 gap-1"><div className="rounded-md bg-[#f3ead9]" /><div className="rounded-md bg-[#e3eedd]" /></div>,
    looks: () => <div className="grid h-8 grid-cols-3 gap-1"><div className="rounded-sm bg-[#dfe3ec]" /><div className="rounded-sm bg-[#f0dcc4]" /><div className="rounded-sm bg-[#d7e3dc]" /></div>,
    deals: ({ tones, ink, round = '' }) => <div className="flex h-6 gap-1"><div className="flex flex-1 flex-col justify-center gap-1"><div className={`h-1 w-6 ${ink}`} /><div className="flex gap-0.5">{[1, 2, 3].map((index) => <div key={index} className={`size-1.5 ${ink}`} />)}</div></div>{[0, 1, 2].map((index) => <div key={index} className={`w-1/4 ${tones[index % tones.length]} ${round}`} />)}</div>,
    fresh: ({ tones, round = '' }) => <div className="grid grid-cols-4 gap-1">{[0, 1, 2, 3].map((index) => <div key={index} className={`h-5 ${tones[(index + 1) % tones.length]} ${round}`} />)}</div>,
    story: ({ tones, ink, round = '' }) => <div className="grid h-7 grid-cols-2 gap-2"><div className="flex flex-col justify-center gap-1"><div className={`h-1.5 w-8 ${ink}`} /><div className={`${bar} h-1 w-full`} /></div><div className={`${tones[0]} ${round}`} /></div>,
    banner: ({ foot }) => <div className={`-mx-2 h-7 opacity-85 ${foot}`} />,
    footer: ({ foot }) => <div className={`-mx-2 -mb-2 mt-auto h-5 ${foot}`} />,
}
for (const [theme, look] of Object.entries(looks)) {
    shapes[`${theme}-hero`] = heroes[theme]
    for (const [name, Part] of Object.entries(parts)) shapes[`${theme}-${name}`] = () => <Part {...look} />
}

// Pictures of templates every installation starts with (backend/src/lib/template-catalog.js),
// by their id. 800 x 600, like every other thumbnail.
const builtIn = { loom, playful, studio }

export const hasPicture = (template) => Boolean(template.thumbnail || builtIn[template.id])

// The picture an admin chose, else the one that comes with the template, else a sketch of its
// sections. One that does not load makes room for the next. Always 4 to 3; className sets the width.
const TemplateThumb = ({ template, page, className = '' }) => {
    const sources = [thumbUrl(template.thumbnail), builtIn[template.id]].filter(Boolean)
    const [failed, setFailed] = useState(0)
    useEffect(() => setFailed(0), [template.thumbnail, template.id])
    const src = sources[failed]

    return (
        <div className={`aspect-[4/3] overflow-hidden rounded-lg border border-slate-200 bg-white ${className}`}>
            {src ? <Image key={failed} src={src} alt={template.name ? `Preview of ${template.name}` : 'Preview'} width={400} height={300} onError={() => setFailed(failed + 1)} className="h-full w-full object-cover object-top" /> : (
                <div aria-hidden="true" style={page?.theme === 'loom' ? clothStyle(template.name || '') : undefined} className={`flex h-full flex-col gap-1.5 p-2 *:shrink-0 ${{ playful: 'bg-play-cream', loom: 'bg-loom-paper' }[page?.theme] || ''}`}>
                    {(page?.sections || []).map(({ id, type, props }) => {
                        const Shape = shapes[type]
                        return Shape && <Shape key={id} {...props} />
                    })}
                </div>
            )}
        </div>
    )
}

export default TemplateThumb
