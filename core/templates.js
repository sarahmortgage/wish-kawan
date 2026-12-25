                                                                

/**
 * Built-in greeting templates (rule-based, no AI).
 * Bahasa Melayu text is a DRAFT until reviewed by a native speaker (see docs/client-moments).
 *
 * Variables: {customer_name} {business_name} {anniversary_year} {years} {celebration_name} {greeting} {milestone}
 * A line that contains {business_name} is dropped when the business name is empty.
 */

                                                                                                             

                           
             
                             
                     
             
               
 

export const TONES                                   = [
  { value: "professional", label: "Professional" },
  { value: "friendly", label: "Friendly" },
  { value: "warm", label: "Warm" },
  { value: "short", label: "Short" },
];

                                   

const T                                                     = {
  birthday: {
    en: {
      professional: "Dear {customer_name},\n\nHappy Birthday! Wishing you good health, happiness and continued success in the year ahead.\n\nBest regards,\n{business_name}",
      friendly: "Happy Birthday, {customer_name}! 🎉\n\nHope you have a great day and an even better year ahead.\n\n— {business_name}",
      warm: "Happy Birthday, {customer_name}! 🎂\n\nThank you for being part of our journey. Wishing you a year full of joy, good health and wonderful moments with your loved ones.\n\nWarm wishes,\n{business_name}",
      short: "Happy Birthday, {customer_name}! Wishing you a wonderful year ahead. 🎉",
    },
    ms: {
      professional: "{customer_name} yang dihormati,\n\nSelamat Hari Jadi! Semoga sentiasa sihat, bahagia dan terus berjaya pada tahun yang mendatang.\n\nSekian, terima kasih.\n{business_name}",
      friendly: "Selamat Hari Jadi, {customer_name}! 🎉\n\nSemoga hari ini menggembirakan dan tahun ini lebih baik daripada sebelumnya.\n\n— {business_name}",
      warm: "Selamat Hari Jadi, {customer_name}! 🎂\n\nTerima kasih kerana bersama kami. Semoga tahun ini dipenuhi kegembiraan, kesihatan yang baik dan detik indah bersama insan tersayang.\n\nSalam mesra,\n{business_name}",
      short: "Selamat Hari Jadi, {customer_name}! Semoga terus bahagia dan sihat. 🎉",
    },
  },
  celebration: {
    en: {
      professional: "Dear {customer_name},\n\n{greeting}! Wishing you and your family peace, happiness and prosperity this {celebration_name}.\n\nBest regards,\n{business_name}",
      friendly: "{greeting}, {customer_name}! 🎉\n\nEnjoy the celebrations with your family and friends.\n\n— {business_name}",
      warm: "{greeting}, {customer_name}!\n\nThank you for your trust and support. May this {celebration_name} bring you and your loved ones joy, good health and many blessings.\n\nWarm wishes,\n{business_name}",
      short: "{greeting}, {customer_name}! Enjoy the celebrations with your loved ones.",
    },
    ms: {
      professional: "{customer_name} yang dihormati,\n\n{greeting}! Semoga anda sekeluarga dikurniakan kesejahteraan, kebahagiaan dan kejayaan sempena {celebration_name}.\n\nSekian, terima kasih.\n{business_name}",
      friendly: "{greeting}, {customer_name}! 🎉\n\nSelamat menyambut bersama keluarga dan rakan-rakan.\n\n— {business_name}",
      warm: "{greeting}, {customer_name}!\n\nTerima kasih atas kepercayaan dan sokongan anda. Semoga {celebration_name} kali ini membawa kegembiraan, kesihatan dan keberkatan kepada anda sekeluarga.\n\nSalam mesra,\n{business_name}",
      short: "{greeting}, {customer_name}! Selamat menyambut bersama insan tersayang.",
    },
  },
  customer_since: {
    en: {
      professional: "Dear {customer_name},\n\nThank you for being our customer for {years} year(s). We truly appreciate your continued trust and look forward to serving you for many more years.\n\nBest regards,\n{business_name}",
      friendly: "Hi {customer_name}! Today marks {years} year(s) since you first joined us. Thank you for sticking with us! 🙌\n\n— {business_name}",
      warm: "Hi {customer_name},\n\nIt has been {years} wonderful year(s) since you became our customer. Thank you for your trust and support. It means a lot to us.\n\nWarm wishes,\n{business_name}",
      short: "Thank you for {years} year(s) with us, {customer_name}! 🙏",
    },
    ms: {
      professional: "{customer_name} yang dihormati,\n\nTerima kasih kerana menjadi pelanggan kami selama {years} tahun. Kami amat menghargai kepercayaan anda dan berharap dapat terus berkhidmat untuk anda.\n\nSekian, terima kasih.\n{business_name}",
      friendly: "Hai {customer_name}! Hari ini genap {years} tahun anda bersama kami. Terima kasih kerana terus menyokong kami! 🙌\n\n— {business_name}",
      warm: "Hai {customer_name},\n\nSudah {years} tahun anda menjadi pelanggan kami. Terima kasih atas kepercayaan dan sokongan anda, ia sangat bermakna bagi kami.\n\nSalam mesra,\n{business_name}",
      short: "Terima kasih atas {years} tahun bersama kami, {customer_name}! 🙏",
    },
  },
  home_purchase: {
    en: {
      professional: "Dear {customer_name},\n\nHappy {anniversary_year} Home Anniversary! We hope your home continues to bring you comfort and happiness.\n\nBest regards,\n{business_name}",
      friendly: "Happy {anniversary_year} Home Anniversary, {customer_name}! 🏡 Hope you're loving every corner of it.\n\n— {business_name}",
      warm: "Happy {anniversary_year} Home Anniversary, {customer_name}! 🏡\n\nWishing you many more wonderful memories in your home. It was a privilege to be part of your journey.\n\nWarm wishes,\n{business_name}",
      short: "Happy {anniversary_year} Home Anniversary, {customer_name}! 🏡",
    },
    ms: {
      professional: "{customer_name} yang dihormati,\n\nSelamat ulang tahun {anniversary_year} memiliki rumah anda! Semoga kediaman anda terus membawa keselesaan dan kebahagiaan.\n\nSekian, terima kasih.\n{business_name}",
      friendly: "Selamat ulang tahun {anniversary_year} rumah baharu, {customer_name}! 🏡 Semoga makin seronok tinggal di sana.\n\n— {business_name}",
      warm: "Selamat ulang tahun {anniversary_year} memiliki rumah anda, {customer_name}! 🏡\n\nSemoga lebih banyak kenangan indah tercipta di rumah anda. Kami gembira dapat menjadi sebahagian daripada perjalanan anda.\n\nSalam mesra,\n{business_name}",
      short: "Selamat ulang tahun {anniversary_year} rumah anda, {customer_name}! 🏡",
    },
  },
  milestone: {
    en: {
      professional: "Dear {customer_name},\n\nCongratulations on {years} year(s) of {milestone}. Thank you for your continued trust.\n\nBest regards,\n{business_name}",
      friendly: "Hi {customer_name}! {years} year(s) of {milestone} today. Congratulations! 🎉\n\n— {business_name}",
      warm: "Hi {customer_name},\n\nCongratulations on {years} year(s) of {milestone}! Wishing you many more years of success.\n\nWarm wishes,\n{business_name}",
      short: "Congratulations on {years} year(s) of {milestone}, {customer_name}! 🎉",
    },
    ms: {
      professional: "{customer_name} yang dihormati,\n\nTahniah atas {years} tahun {milestone}. Terima kasih atas kepercayaan anda yang berterusan.\n\nSekian, terima kasih.\n{business_name}",
      friendly: "Hai {customer_name}! Hari ini genap {years} tahun {milestone}. Tahniah! 🎉\n\n— {business_name}",
      warm: "Hai {customer_name},\n\nTahniah atas {years} tahun {milestone}! Semoga terus maju dan berjaya untuk tahun-tahun mendatang.\n\nSalam mesra,\n{business_name}",
      short: "Tahniah atas {years} tahun {milestone}, {customer_name}! 🎉",
    },
  },
};

export const TEMPLATES             = (Object.keys(T)                      ).flatMap((occasion) =>
  (["en", "ms"]              ).flatMap((language) =>
    TONES.map(({ value: tone }) => ({ id: `${occasion}-${language}-${tone}`, occasion, language, tone, body: T[occasion][language][tone] })),
  ),
);

export function getTemplate(occasion                  , language          , tone      )           {
  return TEMPLATES.find((t) => t.occasion === occasion && t.language === language && t.tone === tone) ;
}

/** Which template set a milestone kind uses. */
export function occasionForMilestone(kind               )                   {
  if (kind === "customer_since") return "customer_since";
  if (kind === "home_purchase") return "home_purchase";
  return "milestone";
}

/** Default wording for {milestone} when the user gave no label. */
export const MILESTONE_PHRASE                                                  = {
  customer_since: { en: "being our customer", ms: "menjadi pelanggan kami" },
  home_purchase: { en: "home ownership", ms: "memiliki rumah" },
  subscription: { en: "your subscription with us", ms: "langganan anda bersama kami" },
  partnership: { en: "our business partnership", ms: "perkongsian perniagaan kita" },
  custom: { en: "this milestone", ms: "pencapaian ini" },
};

                               
                        
                        
                 
                            
                            
                    
                     
 

/** Fills a template. Unknown or empty variables never leave "{…}" in the message. */
export function fillTemplate(body        , vars              )         {
  const value = (k        )         => {
    const v = (vars                                                          )[k];
    return v === undefined || v === null ? "" : String(v);
  };
  const lines           = [];
  for (const line of body.split("\n")) {
    if (line.includes("{business_name}") && !vars.business_name.trim()) {
      // Also drop a dangling sign-off such as "Best regards," right above the name.
      if (lines.length && /,\s*$/.test(lines[lines.length - 1])) lines.pop();
      continue;
    }
    lines.push(line);
  }
  const text = lines.join("\n").replace(/\{([a-z_]+)\}/g, (_, k        ) => value(k).trim());
  // Fix "1 year(s)" → "1 year", others → "years".
  return text
    .replace(/\b1 year\(s\)/g, "1 year")
    .replace(/year\(s\)/g, "years")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
