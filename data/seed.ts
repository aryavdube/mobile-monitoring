import { topics } from "./topics";
import outline from "./outline.json";
import { domains, domain, Lesson } from "../lib/model";
const practices =
  `Think of a manageable demand and a harder one. What changes in your body, mood or actions tell you the difference?
Draw a line from a stressful moment to its first sign and then to something that helped. Look for a repeating cue.
Picture an ordinary busy day. Where do you first feel tension or restlessness? Choose a signal to pause.
Name three things you can see, two things you can feel and one sound you can hear. Keep your eyes open if you like. There is no right response.
If comfortable, notice your shoulders at rest. Let them soften without pushing. Compare how they feel before and after.
Pick an ordinary object. Notice its shape and texture. If your attention drifts, gently bring it back.
Look back at a recent moment of stress. Which of the first few tools would you keep, change or leave behind?
Think of a small frustration. Separate what happened from the first thought that came to mind.
Try finishing this sentence about a setback. Another possible explanation is ___. Which version seems fair?
Name one changeable problem. List two options and choose a first step. Decide when to see how it went.
Make two columns for what is in your hands and what is not. Pick one place to spend your energy.
Think of one person or group you could turn to. Rehearse how you might ask for a small favor.
Compare a coping tool you used with one you meant to use. What made the first one easier to reach?
Pick a small activity that leaves you refreshed. Find a space for it next to something you already do.
Imagine a busy appointment. Pick one support for before, one during and one after it.
Compare two days with different amounts of rest and movement. What else might have affected your stress?
Describe your usual routine and one change you would want to notice. Who could you check in with?
Match one favorite tool to a busy moment and another to a quiet moment. Choose a backup for each.
Build a personal reminder with your early signs, two useful tools, a support and a time to revisit the plan.
Compare how you focus and feel after different nights. What does feeling rested mean to you?
Sketch a usual night from bedtime to getting up. Add any wakeful periods and how you felt the next day.
Map the first light, movement and meal of a typical day. Which cue is most predictable?
Choose a realistic anchor for getting up or winding down. How might it work on a day with different demands?
Look around your sleep space in your mind. Choose one small adjustment to noise, light or comfort.
Pick two quiet things you enjoy. Put them in an order that signals the end of your day.
Compare your first sleep goal with a recent night. Keep a helpful change and choose one question to revisit.
Compare the daylight, meals and movement on two days. What would you like to observe next?
Think about timing of caffeine, nicotine or alcohol and any wakeful periods. What pattern, if any, do you notice?
Choose a quiet, safe activity for a wakeful spell. What would tell you that you feel ready to rest again?
Imagine setting aside a concern on paper. Choose a daytime moment to come back to it.
Picture a familiar peaceful place or notice the support of your chair. Which feels easier before bed?
Sort your sleep strategies into keep, adapt and put aside. Simplify one that feels like work.
Try replacing a prediction about tomorrow with a more open statement. How might you handle a tiring day?
Recall a time you felt low on energy and another when you could doze off. How did rest affect each?
Trace one day from the night before through movement, stress and evening energy. Which connection interests you?
Compare usual sleep timing and need for sleep with a change you would want to discuss with your care team.
Imagine a change of schedule. Choose one part of your routine to retain and a gentle way to restart.
Make a short plan with a bedtime cue, a strategy for difficult nights and someone to ask for support.
Name an everyday task that matters to you. How might movement support that task or your mood?
Sketch a day in blocks of movement and rest. Which parts match your activity estimates and which are missing?
Identify movement you already manage comfortably. What small variation would fit your abilities today?
Turn a broad intention into a specific action with a time, place and easier backup.
Trace a familiar route or seated routine. Find a chance for comfortable movement that works for you.
Choose a natural break in a seated task. Consider a comfortable change of position if appropriate.
Compare an early activity goal with your experience. What has become easier, even if the numbers stayed the same?
Complete this sentence. After an everyday cue, I could try a movement I already know is comfortable.
Look for two short openings in a busy day. Choose one that could fit a familiar activity.
Connect a reason to move with the smallest first step, such as putting a favorite song on.
Pair a barrier like weather or cost with an accessible alternative that needs no travel.
List activities you enjoyed in the past. Which part was fun and how could you bring that part back?
Think of progress beyond steps, like feeling more confident doing an errand. What helped?
Choose an everyday task that uses strength. List questions for your care team about suitable ways to support it.
Think of a reach or turn you use every day. What support helps you feel steady and comfortable?
Talk through a familiar outing. Consider preparation, water, weather, rest and when to stop and ask for advice.
Compare options for a usual day and a low-energy day. Which adaptations would you ask your care team about?
Imagine a week when your routine changes. Pick a flexible backup and a cue to start again without judgment.
Combine a favorite activity, a realistic cue, a barrier, a backup and a source of support into your own plan.`.split(
    "\n",
  );
const safety =
  "Stop if uncomfortable. Peer coaches support everyday choices, not diagnosis, treatment or psychotherapy. Refer clinical questions to the care team. Follow study-approved escalation procedures for concerning symptoms or safety issues.";
export const seed: Lesson[] = outline.map(([title, description], i) => {
  const topic = domains[domain(i)].toLowerCase(),
    exercise = practices[i];
  const [action, ...rest] = exercise.split(/(?<=\.) /);
  const review = [6, 12, 18].includes(i % 19);
  return {
    title,
    description,
    exercise,
    objectives:
      action +
      "\n" +
      (review
        ? "Decide what to keep or adapt."
        : "Choose a change or observation that feels manageable."),
    prep:
      "Review the last goal in the approved system.\nCheck available " +
      topic +
      " trends and prepare the handout.\nReview the approved escalation procedure.",
    check: review
      ? "Looking back, what has changed for you since we started?"
      : "How has " +
        topic +
        " been since we spoke? What happened with your last plan?",
    monitor:
      "Ask about their experience first. Compare typical and unusual days without assuming a cause. If data are missing, use their account alone.",
    question: [
      "Does a change in heart rate fit how that day felt, or might something else have been happening?",
      "How does the sleep estimate compare with how rested you felt?",
      "What movement or effort might be missing from the step count?",
    ][domain(i)],
    intro: review
      ? "Compare earlier plans with what happened. Notice effort and changes that a device would miss."
      : "Ask before offering an example. Let the Veteran choose a situation that feels comfortable to discuss.",
    invite:
      topics[i][0] +
      " Would you like to try an activity or just talk it through?",
    debrief: rest.join(" ") + " What felt useful or difficult?",
    goal: "What might you try next? If something gets in the way, what would be easier?",
    example: topics[i][1],
    wrap: "Reflect back what mattered, any barriers and the choice to set or skip a goal. Confirm next contact.",
    safety: [
      safety,
      "Avoid prescribing sleep targets or changes to medication or substance use. " +
        safety,
      "Adapt the discussion to the Veteran’s abilities and existing care guidance. Do not prescribe an exercise routine. " +
        safety,
    ][domain(i)],
    handout:
      "Try this at your own pace, or skip it. " +
      exercise +
      "\nWhat would make this easier on a difficult day?",
    pdf: false,
    image: false,
  };
});
Object.assign(seed[3], {
  title: "Breathing & Grounding",
  description:
    "Recognize physical signs of stress and explore two optional coping strategies, comfortable breathing and sensory grounding.",
  objectives:
    "Identify a personal sign of rising stress.\nExplain the difference between breathing and grounding.\nTry a technique or choose an alternative.\nChoose an achievable practice goal, if desired.",
  prep: "Review the previous goal and relevant notes in the approved system.\nCheck available trends. Device estimates are imperfect.\nHave the Veteran handout ready.\nReview study-approved escalation procedures.",
  check:
    "How have things been going since we last spoke? Were there moments when you noticed stress building? What helped, even a little?",
  monitor:
    "Invite the Veteran to describe their experience first. Look at trends together, not isolated readings. If data are missing, continue with their experience alone.",
  question:
    "Does anything in these patterns match what you noticed? Or does it tell a different story?",
  intro:
    "Comfortable breathing means noticing the natural breath. Grounding shifts attention to the sights, sensations and sounds around you.",
  invite:
    "Some people find it helpful to notice their breathing. Others prefer focusing on what is around them. Would you like to try one, or would you rather talk through the options?",
  debrief:
    "What did you notice? Did any part feel helpful or uncomfortable? Would you want to use this again, change it, or try something else?",
  goal: "When might you want to try this? How confident do you feel? What might get in the way? Would a smaller goal be more realistic?",
  example:
    "Before my next appointment, I will try the 3-2-1 grounding exercise once and notice whether it feels useful.",
  wrap: "Summarize the preferred technique, whether it felt useful, the goal or decision not to set one, likely barriers and next contact. Document only in the study-approved system.",
  safety:
    "Never insist on breathing or mindfulness if distress increases. Offer grounding or another option. Wearable data are not clinical alerts. " +
    safety,
  handout:
    "Stress can show up as tense muscles, racing thoughts, restlessness or trouble focusing. You can try a brief pause to see what helps you feel steadier. You do not have to make stress disappear. These are options, not tests.",
  pdf: true,
});
