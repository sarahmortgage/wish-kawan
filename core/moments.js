                                                                                       
import { addDays, completedYears, diffDays, endOfMonth, occurrencesBetween, parseISO } from "./dates.js";
import { celebrationsBetween,                            } from "./celebrations.js";

/** Builds the list of upcoming moments (birthdays, anniversaries, celebrations) for the dashboard. */

                                                                  

                         
                                                            
              
                   
                
                   
                     
                       
                                
                                                                        
                 
                                      
                                                                       
                        
 

export const momentKey = (type            , ref        , date         ) => `${type}:${ref}:${date}`;

export function buildMoments(state          , from         , to         , today         )           {
  const rule = state.settings.feb29Rule;
  const out           = [];
  for (const c of state.contacts) {
    if (!c.birthday) continue;
    for (const date of occurrencesBetween(c.birthday.month, c.birthday.day, from, to, rule))
      out.push({ key: momentKey("birthday", c.id, date), type: "birthday", date, daysAway: diffDays(today, date), contactId: c.id });
  }
  const contactIds = new Set(state.contacts.map((c) => c.id));
  for (const m of state.milestones) {
    if (!contactIds.has(m.contactId)) continue;
    const p = parseISO(m.date);
    if (!p) continue;
    for (const date of occurrencesBetween(p.m, p.d, from, to, rule)) {
      const years = completedYears(m.date, date);
      if (years < 1) continue; // the start date itself is not an anniversary
      out.push({
        key: momentKey("milestone", m.id, date), type: "milestone", date, daysAway: diffDays(today, date),
        contactId: m.contactId, milestoneId: m.id, milestoneKind: m.kind, years,
      });
    }
  }
  for (const occ of celebrationsBetween(from, to, state.settings.followedCelebrations)) {
    out.push({
      key: momentKey("celebration", occ.key, occ.date), type: "celebration", date: occ.date, daysAway: diffDays(today, occ.date),
      celebration: occ, contactIds: state.contacts.filter((c) => c.festiveGreetings.includes(occ.key)).map((c) => c.id),
    });
  }
  const order                             = { celebration: 0, birthday: 1, milestone: 2 };
  return out.sort((a, b) => a.date.localeCompare(b.date) || order[a.type] - order[b.type] || a.key.localeCompare(b.key));
}

                                  
                                      
                   
                  
                     
                  
                           
                                                                          
                           
 

export const MISSED_LOOKBACK_DAYS = 7;

export function dashboardGroups(state          , today         )                  {
  const all = buildMoments(state, addDays(today, -MISSED_LOOKBACK_DAYS), addDays(today, 40), today);
  const monthEnd = endOfMonth(today);
  const offsets = new Set        (state.settings.reminderOffsets);
  const pending = (m        ) => !state.actions[m.key];
  return {
    missed: all.filter((m) => m.daysAway < 0 && pending(m)),
    today: all.filter((m) => m.daysAway === 0),
    tomorrow: all.filter((m) => m.daysAway === 1),
    next7: all.filter((m) => m.daysAway >= 2 && m.daysAway <= 7),
    laterThisMonth: all.filter((m) => m.daysAway > 7 && m.date <= monthEnd),
    remindersToday: all.filter((m) => m.daysAway >= 0 && offsets.has(m.daysAway) && pending(m)),
  };
}

/** Every upcoming birthday (next 12 months), soonest first. */
export function upcomingBirthdays(state          , today         )           {
  return buildMoments(state, today, addDays(today, 365), today).filter((m) => m.type === "birthday");
}

export function contactName(c                     )         {
  if (!c) return "Unknown contact";
  return c.preferredName?.trim() || c.fullName;
}

export function milestonesFor(state          , contactId        )              {
  return state.milestones.filter((m) => m.contactId === contactId);
}
