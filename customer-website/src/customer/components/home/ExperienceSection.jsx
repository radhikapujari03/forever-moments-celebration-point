import { motion } from 'framer-motion';
import { Heart, Lock, Sparkles } from 'lucide-react';
import { MEDIA } from '../../../assets/media';
import { Button } from '../../../components/Button';
import { useLanguage } from '../../../hooks/useLanguage';
import { SectionHeading } from '../SectionHeading';

export function ExperienceSection({ onBookNow }) {
  const { tr } = useLanguage();

  const occasionServices = [
    tr('Birthday celebrations', 'वाढदिवस सेलिब्रेशन'),
    tr('Anniversary celebrations', 'अ‍ॅनिव्हर्सरी सेलिब्रेशन'),
    tr('Couple surprises', 'कपल सरप्राइज'),
    tr('Private celebrations', 'खाजगी सेलिब्रेशन'),
    tr('Group celebrations', 'ग्रुप सेलिब्रेशन'),
    tr('Special occasion surprises', 'खास प्रसंग सरप्राइज'),
  ];

  const experiencePillars = [
    {
      icon: Lock,
      title: tr('100% Private Venue', '१००% खाजगी जागा'),
      detail: tr(
        'Dedicated air-conditioned hall reserved exclusively for your celebration.',
        'तुमच्या सेलिब्रेशनसाठी पूर्णपणे राखीव एसी हॉल.'
      ),
    },
    {
      icon: Sparkles,
      title: tr('Effortless Surprises', 'सुलभ सरप्राइज नियोजन'),
      detail: tr(
        'Balloon styling, LED tags, bubble or fog entries ready before you arrive.',
        'तुम्ही येण्यापूर्वी बलून सजावट, एलईडी टॅग्स, बबल आणि फॉग एन्ट्री सज्ज.'
      ),
    },
    {
      icon: Heart,
      title: tr('Couples & Groups', 'कपल्स आणि ग्रुपसाठी'),
      detail: tr(
        'Flexible private experiences for romantic dates or groups up to 10 guests.',
        'रोमँटिक डेटपासून १० पाहुण्यांच्या ग्रुपपर्यंत सर्व सेलिब्रेशनसाठी.'
      ),
    },
  ];

  return (
    <section id="about" className="scroll-mt-24 py-20 sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="relative lg:col-span-6"
        >
          <div className="overflow-hidden rounded-3xl border border-charcoal-border bg-charcoal shadow-2xl shadow-black/25">
            <img
              src={MEDIA.experienceVenue}
              alt="Private celebration setup at Forever Moments Celebration Point"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="mt-4 rounded-2xl border border-champagne/35 bg-charcoal/95 p-4 shadow-xl sm:absolute sm:-right-5 sm:-bottom-5 sm:mt-0 sm:max-w-xs">
            <p className="font-display text-lg font-semibold text-champagne">
              {tr('Curated For Every Occasion', 'प्रत्येक प्रसंगासाठी खास')}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-text">
              {occasionServices.join(' • ')}
            </p>
          </div>
        </motion.div>

        <div className="lg:col-span-6">
          <SectionHeading
            align="left"
            eyebrow={tr('The Experience', 'अनुभव')}
            title={tr(
              'Every Celebration Deserves Something Special',
              'प्रत्येक सेलिब्रेशन खास असलेच पाहिजे'
            )}
            subtitle={tr(
              'At Forever Moments Celebration Point, we turn ordinary evenings into treasured memories. Whether you are planning a romantic couple surprise, an intimate anniversary, or a lively birthday with friends, our private hall is styled and ready from the moment you step in.',
              'फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंटमध्ये आम्ही सामान्य संध्याकाळही आठवणीत राहणाऱ्या क्षणात बदलतो. रोमँटिक कपल सरप्राइज, अ‍ॅनिव्हर्सरी किंवा मित्रांसोबतचा वाढदिवस असो, आमचा खाजगी हॉल तुमच्या स्वागतासाठी सज्ज असतो.'
            )}
          />

          <div className="mt-8 space-y-4">
            {experiencePillars.map(({ icon: Icon, title, detail }) => (
              <div
                key={title}
                className="flex items-start gap-4 rounded-2xl border border-charcoal-border bg-charcoal/70 p-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/30 bg-champagne/10 text-champagne">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
                  <p className="mt-0.5 text-sm text-muted-text">{detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button onClick={() => onBookNow?.()} variant="primary">
              {tr('Plan Your Surprise', 'सरप्राइज प्लान करा')}
            </Button>
            <Button to="/about" variant="secondary">
              {tr('More About Us', 'आमच्याबद्दल अधिक')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ExperienceSection;
