import 'dotenv/config'
import { getPayload } from 'payload'

import { lexicalParagraphs } from '../globals/_lexical'
import config from '../payload.config'
import { logger } from '../lib/logger'

const insights = [
  {
    slug: 'understanding-corporate-bonds-in-india',
    title: 'Understanding Corporate Bonds in India',
    category: 'bond_basics',
    excerpt:
      'A grounded primer on listed corporate bonds in India — what they are, how the cashflows work, how yields are quoted, and the real risks every retail investor should understand before committing capital.',
    paragraphs: [
      'A corporate bond is a contract. A company borrows money from investors and agrees to pay periodic interest (the coupon) plus return the original principal at maturity. In India, listed corporate bonds trade on NSE and BSE, which gives investors a secondary-market exit before maturity if they need liquidity.',
      'The headline numbers an investor sees on a bond card — face value, coupon rate, yield-to-maturity, current yield — answer different questions. Face value is the per-bond principal that will be returned at maturity (typically ₹1,000 or ₹10,000 in India). Coupon rate is the percentage of face value paid as interest each year. YTM is the indicative total return if the bond is held to maturity, accounting for any premium or discount over face value. Current yield is the simpler annual income divided by current price.',
      'Why do bonds trade at premium or discount? Once a bond is issued, interest rates in the broader economy keep moving. When rates fall, existing bonds with higher coupons become more attractive — buyers bid them up above face value, and YTM ends up below the coupon rate. When rates rise, the opposite happens: existing bonds become less attractive and trade at a discount, so YTM ends up above the coupon rate.',
      'Credit risk is the other axis. A AAA-rated PSU and a AA-rated NBFC may both offer 9% coupons, but the market prices them differently because the probability of default differs. Rating agencies publish ratings (CRISIL, ICRA, CARE, India Ratings, Brickwork, Acuité) with outlooks (Stable, Positive, Negative, Rating Watch). Ratings are opinions, not guarantees, and ratings can be downgraded — sometimes sharply.',
      'For most retail investors building a fixed-income allocation, the practical questions are: how long can I lock up this money (tenor)? What is the credit quality of the issuer (rating, sector, track record)? Is the bond listed and reasonably liquid in case I need an early exit (NSE-listed and BSE-listed are both fine)? And is the post-tax YTM competitive vs alternatives like fixed deposits or debt mutual funds?',
      'A bond ladder — splitting capital across bonds maturing in different years — gives steady cashflow and re-invests at prevailing rates without taking a big duration bet. It is one of the simplest ways to deploy a debt allocation without trying to time interest rates.',
      'Finally, indicative prices and yields shown on listing platforms (including this one) are sourced as of the previous trading day and subject to change. Actual transaction prices may differ. Always read the information memorandum and offer-related documents before transacting.',
    ],
  },
  {
    slug: 'listed-vs-unlisted-bonds-sebi-2024-rules',
    title: "Listed vs Unlisted Bonds: What SEBI's 2024 Rules Mean for You",
    category: 'regulatory_updates',
    excerpt:
      'SEBI tightened the rules around unlisted bonds in late 2023 and 2024, mostly to protect retail investors from instruments that were being mass-marketed without the safeguards listed bonds carry. Here is a plain-English summary of what changed and why it matters.',
    paragraphs: [
      'For years, a parallel market in unlisted, privately-placed bonds grew quickly in India. These bonds bypassed the exchange listing route, were often sold via online platforms with attractive YTM headlines, and gave issuers a faster, cheaper path to raise debt from retail and HNI investors. The flip side: these instruments had weaker disclosure requirements, no exchange-mandated price discovery, and a much smaller secondary market if investors needed to exit before maturity.',
      'SEBI started turning the screws in 2023 with circulars limiting how unlisted bonds could be offered to retail investors. By late 2024, the practical effect was that most online platforms could no longer offer unlisted bonds to retail clients except under specific accredited-investor conditions. Listed bonds — those that trade on NSE or BSE — remain freely accessible.',
      'Why this matters for the average investor: listed bonds come with several built-in protections. Issuers must file a detailed prospectus or information memorandum before listing. Ratings are publicly disclosed. Trades happen on regulated exchanges with daily price discovery. There is a secondary market, however thin, where an investor can exit before maturity. None of these are guarantees against default, but they raise the floor on transparency.',
      'For platforms that distribute bonds (including this site), the practical change is that we only feature bonds listed on NSE, BSE, or both. Unlisted bonds are not permitted. If you encounter a platform still offering unlisted bonds to retail investors at this point, that itself is a red flag worth investigating.',
      'A note on liquidity. Listed does not automatically mean liquid. Many corporate bonds in India trade only sporadically — sometimes once a week, sometimes less. The bid-ask spread can be wide. Treat any "exit anytime" claim with skepticism: in practice, you may need to wait days or weeks for a fair buyer to appear, and the executable price may be a few percent away from the indicative quote.',
      'Tax treatment did not change under these rules. Coupon income is taxed at slab rates. Capital gains on listed bonds held over 12 months are taxed at 12.5% without indexation under the 2024 rules; held under 12 months, at slab rates. This is general information, not tax advice — consult a CA for your situation.',
      'Bottom line: the listed-only rule is a good thing for the average investor. It narrows the universe but raises the average quality and disclosure level. If a bond is worth holding, it is almost always worth being listed.',
    ],
  },
  {
    slug: 'how-to-build-a-bond-ladder-for-retirement-income',
    title: 'How to Build a Bond Ladder for Retirement Income',
    category: 'investor_education',
    excerpt:
      'A bond ladder is one of the simplest and most resilient ways to generate steady fixed-income cashflow in retirement. Here is how to think about constructing one, with practical examples and the trade-offs to know.',
    paragraphs: [
      'A bond ladder is a portfolio of bonds with staggered maturity dates. Instead of putting ₹20 lakh into a single 5-year bond, you might put ₹4 lakh each into bonds maturing in 1, 2, 3, 4, and 5 years. Each year, one bond matures and that capital can be re-invested into a new 5-year bond — the longest "rung" of the ladder. This produces a steady stream of maturing principal and avoids two of the biggest risks in fixed income: reinvestment risk and duration risk.',
      'Reinvestment risk is the risk that when your bond matures, prevailing rates are lower and you have to settle for a worse coupon. Duration risk is the risk that if rates rise sharply, the market price of long-tenure bonds drops materially. A ladder doesn\'t eliminate either, but it spreads them out. Each year, only one-fifth of the portfolio is re-investing at new rates.',
      'Practical example for a retiree with ₹50 lakh earmarked for fixed-income cashflow. Build a 5-rung ladder of ₹10 lakh each, with maturities at 1, 2, 3, 4, and 5 years. Pick high-quality issuers — AAA PSUs, blue-chip NBFCs with stable ratings — to keep credit risk low. Mix annual and semi-annual coupons so cashflow lands in different months. Target indicative YTMs of 7.5-9% across the rungs depending on credit quality, current rate environment, and tax bracket.',
      'On the day a rung matures, you have two choices: spend the principal as needed for retirement expenses, or re-invest in a fresh 5-year bond at whatever rate prevails. Most retirees do a mix — fund near-term expenses from the maturing principal, re-invest the rest. This is the core mechanic of laddering.',
      'A few practical caveats. First, ladders work best with quality issuers. Don\'t reach for a 12% YTM in your ladder unless you understand and accept the credit risk; one default in a 5-rung ladder is a 20% capital hit. Second, you need enough capital that the per-rung amount makes sense — below ₹10 lakh total, the ladder becomes hard to construct because minimum order quantities and limited issuer choice make diversification difficult. Third, listed bonds give you the option (not the obligation) to exit a rung early if your circumstances change. Use that flexibility sparingly — frequent exits leak transaction costs.',
      'Compared to a debt mutual fund, a bond ladder gives you defined cashflows and a defined maturity for each bond, with no expense ratio drag. The trade-off is that you have to do the work — pick the bonds, place the orders, track maturities. A liquid debt fund is more hands-off but exposes you to NAV volatility and fund-level reinvestment decisions you don\'t control.',
      'Compared to a fixed deposit ladder, corporate bonds typically offer higher YTM but with credit risk and (slightly) more complex tax treatment. FDs are easier but yield less. Many retirees blend the two: an FD ladder for the most critical cashflow, a corporate bond ladder for the surplus that can tolerate some credit risk for higher yield.',
      'Indicative yields and ratings on this site are sourced as of the previous trading day and subject to change. Before investing, read the information memorandum and consider talking to an advisor about your overall portfolio fit.',
    ],
  },
]

async function seedInsights() {
  if (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET) {
    logger.error('DATABASE_URL / PAYLOAD_SECRET not set. Aborting seed.')
    process.exit(1)
  }

  const payload = await getPayload({ config })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const create = payload.create as (args: any) => Promise<{
    id: string | number
  }>

  const teamList = await payload.find({ collection: 'team', limit: 1 })
  if (teamList.totalDocs === 0) {
    logger.warn(
      'No team members exist yet — insight author is required. Add a team member via /admin/collections/team and re-run.',
    )
    process.exit(0)
  }
  const authorId = teamList.docs[0]!.id

  const mediaList = await payload.find({ collection: 'media', limit: 1 })
  if (mediaList.totalDocs === 0) {
    logger.warn(
      'No media uploaded yet — coverImage is required. Upload one image via /admin/collections/media and re-run.',
    )
    process.exit(0)
  }
  const coverMediaId = mediaList.docs[0]!.id

  for (const insight of insights) {
    const existing = await payload.find({
      collection: 'insights',
      where: { slug: { equals: insight.slug } },
      limit: 1,
    })
    if (existing.totalDocs > 0) {
      logger.info({ slug: insight.slug }, 'Insight already exists, skipping.')
      continue
    }

    const created = await create({
      collection: 'insights',
      data: {
        title: insight.title,
        slug: insight.slug,
        status: 'published',
        excerpt: insight.excerpt,
        coverImage: coverMediaId,
        content: lexicalParagraphs(insight.paragraphs),
        author: authorId,
        category: insight.category,
      },
    })
    logger.info(
      { slug: insight.slug, id: created.id, title: insight.title },
      'Insight seeded.',
    )
  }

  logger.info({ count: insights.length }, 'Insights seed complete.')
  process.exit(0)
}

seedInsights().catch((err) => {
  logger.error({ err }, 'Insights seed failed.')
  process.exit(1)
})
