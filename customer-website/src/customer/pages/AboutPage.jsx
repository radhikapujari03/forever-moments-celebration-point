import { motion } from 'framer-motion';
import {
  Film,
  Gift,
  Heart,
  Lock,
  PartyPopper,
  Sparkles,
  Users,
  Wind,
} from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import { Button, SectionHeading } from '../components';

export function AboutPage({ onBookNow }) {
  const { tr } = useLanguage();

  usePageMeta({
    title: tr(
      'About Us | Forever Moments Celebration Point',
      'आमच्याबद्दल | फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट'
    ),
    description: tr(
      'Discover Forever Moments Celebration Point — a private, air-conditioned venue with romantic and birthday decorations for couples and groups.',
      'कपल्स आणि ग्रुपसाठी रोमँटिक व वाढदिवस सजावटीसह खाजगी एसी सेलिब्रेशन हॉल.'
    ),
  });

  const aboutHighlights = [
    {
      icon: Lock,
      title: tr('Private Celebration Experience', 'खाजगी सेलिब्रेशन अनुभव'),
      description: tr(
        'Every booking gives you dedicated access to an intimate, distraction-free venue tailored around your closest moments.',
        'प्रत्येक बुकिंगमध्ये तुमच्या खास क्षणांसाठी पूर्णपणे राखीव व शांत जागा मिळते.'
      ),
    },
    {
      icon: PartyPopper,
      title: tr('Romantic & Birthday Decorations', 'रोमँटिक आणि वाढदिवस सजावट'),
      description: tr(
        'Thoughtfully styled floor balloons, glowing LED tags, and warm ambient lighting designed for birthdays and anniversaries.',
        'वाढदिवस आणि अ‍ॅनिव्हर्सरीसाठी आकर्षक बलून सजावट, एलईडी टॅग्स आणि उबदार लाइटिंग.'
      ),
    },
    {
      icon: Gift,
      title: tr('Special Surprises', 'खास सरप्राइजेस'),
      description: tr(
        'From dramatic bubble and fog entries to custom timing reveals, we help turn heartfelt surprise ideas into reality.',
        'बबल आणि फॉग एन्ट्रीपासून खास सरप्राइज नियोजनापर्यंत सर्व काही साकार करा.'
      ),
    },
    {
      icon: Wind,
      title: tr('Comfortable AC Hall', 'आरामदायी एसी हॉल'),
      description: tr(
        'Relax and celebrate at ease inside our air-conditioned hall, prepared before your arrival so you can focus on the moment.',
        'तुमच्या आगमनापूर्वीच सज्ज असलेला वातानुकूलित खाजगी हॉल.'
      ),
    },
    {
      icon: Film,
      title: tr('Entertainment Facilities', 'मनोरंजन सुविधा'),
      description: tr(
        'Enjoy music playback, a private mini theatre or projector screen depending on your package, and an illuminated selfie mirror.',
        'म्युझिक सिस्टम, खाजगी मिनी थिएटर / प्रोजेक्टर स्क्रीन आणि सेल्फी मिररचा आनंद घ्या.'
      ),
    },
    {
      icon: Users,
      title: tr('Celebrations for Couples & Groups', 'कपल्स आणि ग्रुपसाठी योग्य'),
      description: tr(
        'Flexible celebration packages crafted for romantic dates for two, close gatherings of 2–5 guests, or group parties up to 10 people.',
        'दोन व्यक्तींच्या रोमँटिक डेटपासून १० पाहुण्यांच्या ग्रुप पार्टीपर्यंत सर्व पॅकेजेस.'
      ),
    },
  ];

  const { siteSettings } = useAppContext();
  const businessName =
    siteSettings?.businessName || tr('Forever Moments Celebration Point', 'फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट');
  const businessSubtitle =
    siteSettings?.businessDescription ||
    tr(
      `${businessName} is a dedicated private celebration and surprise event venue built to make birthdays, anniversaries, and heartfelt milestones effortless and memorable.`,
      `${businessName} हे वाढदिवस, अ‍ॅनिव्हर्सरी आणि खास क्षण संस्मरणीय करण्यासाठी बनवलेले खाजगी सेलिब्रेशन ठिकाण आहे.`
    );
  const customAboutParagraphs = (siteSettings?.aboutContent || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="py-14 sm:py-20">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={tr('About Us', 'आमच्याबद्दल')}
          title={tr(
            'A Private Venue Crafted For Unforgettable Celebrations',
            'अविस्मरणीय सेलिब्रेशनसाठी खाजगी ठिकाण'
          )}
          subtitle={businessSubtitle}
        />

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="grid gap-4 sm:grid-cols-2 lg:col-span-6"
          >
            <div className="overflow-hidden rounded-3xl border border-charcoal-border bg-charcoal shadow-xl">
              <img
                src="/images/hero-celebration.jpg"
                alt="Warm ambient lighting at Forever Moments Celebration Point"
                className="aspect-[3/4] w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="overflow-hidden rounded-3xl border border-champagne/30 bg-charcoal shadow-xl sm:mt-8">
              <img
                src="/images/anniversary-heart-cake.jpg"
                alt="Romantic rose petals and anniversary heart cake decoration"
                className="aspect-[3/4] w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-champagne/35 bg-charcoal px-4 py-1 text-xs font-medium uppercase tracking-[0.2em] text-champagne">
              <Heart className="h-3.5 w-3.5 text-blush" />
              {tr('Our Vision', 'आमचा दृष्टिकोन')}
            </span>
            <h2 className="font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
              {tr(
                'Warm Gold Lighting, Intimate Comfort, Zero Crowds',
                'उबदार प्रकाशयोजना, संपूर्ण आराम आणि शून्य गर्दी'
              )}
            </h2>
            {customAboutParagraphs.length > 0 ? (
              customAboutParagraphs.map((paragraph, index) => (
                <p
                  key={index}
                  className="text-sm leading-relaxed text-muted-text sm:text-base"
                >
                  {paragraph}
                </p>
              ))
            ) : (
              <>
                <p className="text-sm leading-relaxed text-muted-text sm:text-base">
                  {tr(
                    `Whether you are planning a quiet romantic evening for two or a joyful birthday surprise with friends, ${businessName} prepares the entire venue before you step in — from glowing LED signage and floor balloons to custom music and screening comfort.`,
                    `दोघांची शांत रोमँटिक संध्याकाळ असो किंवा मित्रांसोबतचा आनंदी वाढदिवस, ${businessName} मध्ये तुमच्या आगमनापूर्वीच एलईडी बोर्ड, बलून सजावट, म्युझिक आणि स्क्रीनची संपूर्ण तयारी केलेली असते.`
                  )}
                </p>
                <p className="text-sm leading-relaxed text-muted-text sm:text-base">
                  {tr(
                    'With transparent pricing across Standard, Premium, and Platinum celebration packages, you know exactly what is included while tailoring extras such as fog entry or photography support to match your celebration.',
                    'स्टँडर्ड, प्रीमियम आणि प्लॅटिनम पॅकेजेसमधील पारदर्शक दरांसह तुम्हाला सर्व समावेशांची स्पष्ट माहिती मिळते आणि फॉग एन्ट्री किंवा फोटोग्राफीसारख्या अतिरिक्त सेवा निवडता येतात.'
                  )}
                </p>
              </>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button onClick={() => onBookNow?.()} variant="primary" size="md">
                {tr('Book Your Celebration', 'सेलिब्रेशन बुक करा')}
              </Button>
              <Button to="/packages" variant="outline" size="md">
                {tr('Explore Packages', 'पॅकेजेस पहा')}
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={tr('What Sets Us Apart', 'आमची वैशिष्ट्ये')}
          title={tr('Designed Around Your Celebration', 'तुमच्या सेलिब्रेशननुसार रचलेले')}
          subtitle={tr(
            'Six thoughtful details behind every private booking at Forever Moments Celebration Point.',
            'फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंटमधील प्रत्येक खाजगी बुकिंगमागील सहा खास वैशिष्ट्ये.'
          )}
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {aboutHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35 }}
                className="rounded-2xl border border-charcoal-border bg-charcoal p-6 transition-colors hover:border-champagne/50"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-champagne/30 bg-deep-black text-champagne">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-text">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-champagne/35 bg-charcoal/80 p-8 text-center sm:p-12">
          <Sparkles className="mx-auto h-7 w-7 text-champagne" />
          <h2 className="mt-4 font-display text-2xl font-semibold text-white sm:text-3xl">
            {tr('Ready to Plan Your Surprise?', 'सरप्राइज प्लान करण्यासाठी तयार आहात?')}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-text sm:text-base">
            {tr(
              'Check live time-slot availability, compare packages, or reserve your date online in under two minutes.',
              'थेट वेळ उपलब्धता तपासा, पॅकेजेस तुलना करा किंवा दोन मिनिटांत तारीख आरक्षित करा.'
            )}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button to="/availability" variant="secondary" size="md">
              {tr('Check Availability', 'उपलब्धता तपासा')}
            </Button>
            <Button onClick={() => onBookNow?.()} variant="primary" size="md">
              {tr('Book Now', 'आत्ता बुक करा')}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
