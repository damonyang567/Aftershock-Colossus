import {stories, mailStops} from "./stories.js";
import {letterAlbum} from "./album.js";

function collecting(g) {
  return !g.coop && !g.bot && !g.runStats?.demo && !g.runStats?.coop && !g.benchmark;
}

function distanceSq(a, b) {
  const x = a[0] - b[0], z = a[1] - b[1];
  return x*x + z*z;
}

// The pin is on the apron. Keep the second, shorter reach for a runner
// coming around the back of the cabinet, as in Outbreak.
function inReach(letter, p) {
  return distanceSq(letter.p, p) <= 2.25**2 || distanceSq(letter.box, p) <= 1.85**2;
}

// Create one of these per simulation. Play Again keeps the album and last
// stop, but starts the new route with no envelopes or reward yet.
export function paperRouteRules(profile, faceLabel) {
  const {keepLetter, finishedStories} = letterAlbum(profile);
  const stops = mailStops();
  const routes = Object.keys(stories).map(id => ({
    id,
    stops: stories[id].stops.map(name => stops[name])
  }));

  function pickRoute(g, retry, draw = Math.random()) {
    const choices = routes.filter(route => route.stops[0] !== g.paperRoute?.first);
    const roll = draw * choices.length;
    const choice = choices[Math.floor(roll)];
    if (!collecting(g)) return choice;

    // A retry spends the same one draw as a new run. The title preview
    // can also pass in its existing draw and leave the next one untouched.
    if (retry && !g.rushHour && !g.runStats?.rushHour) {
      const repeat = routes.find(route => route.id === retry.id);
      if (repeat) return repeat;
    }

    const done = finishedStories();
    if (!done.has(choice.id) || done.size === routes.length) return choice;
    const unread = choices.filter(route => !done.has(route.id));
    if (unread.length) return unread[Math.floor((roll % 1) * unread.length)];
    // The previous first stop may be the only unread story left.
    return routes.find(route => !done.has(route.id));
  }

  function createPaperRoute(g, west, sound, retry, draw, saved = 0) {
    // A checkpoint resumes the dealt story, even in a mode where a
    // voluntary retry would be ignored. It never spends another draw.
    const restored = retry?.checkpoint && routes.find(route => route.id === retry.id);
    const route = restored || pickRoute(g, retry, draw);
    const id = route.id;
    const story = stories[id];
    const letters = route.stops.map((stop, index) => {
      const count = ' · ' + (index + 1) + '/3';
      const name = 'Paper Route' + count;
      const target = stop.vane ? 'blue pinwheel' : 'pink letter';
      // The number stays on the map. Reveal the title on approach only
      // after the opening note, and teach the reward just once.
      const approach = (index ? story.name : 'Paper Route') + count + '\n' +
        (index === 2 ? 'Walk up · Heal + full regen' : 'Walk to the ' + target +
          (index ? '' : ' · Full regen at 3/3'));
      return {...stop, name, text:name, color:'#ff9ed1', approach};
    });
    const local = () => !g.coop && !g.bot && g.world === west;
    let found = saved, receipt = '', brief = '', duration = 0, reply, pickup, launch;
    let lastVisit = saved && saved < 3 ? letters[saved - 1] : null, nextClue;

    function update() {
      if (!local() || found === 3 || !(g.health > 0) || g.ride || g.stumble || g.cycle ||
          (g.state !== 'wave' && g.state !== 'break')) return;
      const letter = letters[found];
      if (letter.blocked) return;

      // Fly once when crossing the inside of the open south shutter.
      if (id === 'plane' && found === 1 && launch === undefined && collecting(g) &&
          g.breezeway?.open && g.breezeway.crossed) launch = g.time;

      // Destruction can move consecutive stops onto the same surviving
      // pavement. One visit must never collect a whole story in three ticks.
      if (lastVisit) {
        if (!lastVisit.blocked && inReach(lastVisit, g.p)) return;
        lastVisit = null;
      }
      // Only probe the live floor and sightline after the cheap radii
      // and the previous visit have both cleared.
      if (!inReach(letter, g.p) || (g.canTake && !g.canTake(letter))) return;
      const {box, y = 0} = letter;
      found++;
      if (collecting(g) && !g.runStats?.streetReview) keepLetter(id, found);

      if (found === 3) {
        reply = {id, box, y, at:g.time};
        // Report the difference the survivor sees on the whole-HP meter.
        const heal = 100 - Math.ceil(g.health);
        (g.runStats ??= {}).paperRoute = true;
        if (g.health < 100) g.health = 100;
        const gain = '3/3 · ' + (heal > 0 ? '+' + heal + ' HP' : 'Full HP');
        brief = gain + ' · Full regen';
        receipt = '“' + story.notes[2] + '”\nGOOD NEWS ' + gain + ' · Regen to 100 all run';
        sound.post('rare');
      } else {
        lastVisit = letter;
        pickup = {box, y, at:g.time, vane:letter.vane};
        receipt = '';
        sound.post(found === 1 ? 'take' : 'second');
      }
      duration = 4.2 + (g.noticeTime || 0);
    }

    return {
      id, update,
      first: route.stops[0],
      get found() { return found; },
      get leaving() { return !!lastVisit; },
      get previous() { return letters[found - 1]; },
      get retry() {
        const stats = g.runStats;
        if (found === 2 && g.state === 'over' && g.health === 0 && collecting(g) &&
            !g.rushHour && !stats?.rushHour && !stats?.victory && !stats?.teamVictory)
          return {id, name:story.name};
      },
      get flight() {
        return launch !== undefined && found === 1 && letters[1].landmark === letters[1].key &&
          local() && collecting(g) &&
          g.health && !g.ride ? g.time - launch : -1;
      },
      get pickup() { return pickup && found < 3 && local() ? pickup : null; },
      get reply() { return local() ? reply : null; },
      get complete() { return found === 3; },
      get objective() { return local() ? letters[found] ?? null : null; },
      get hint() {
        if (!local() || g.noticeTime || g.downTime || g.hideMail) return '';
        const letter = letters[found];
        // Match the HUD's elapsed-time test at the last 20 Hz sample.
        // Combat keeps a single line. The full note stays in Controls.
        const event = reply || pickup;
        if (event && g.time - event.at < duration) {
          if (!letter) {
            if (g.fighting) return brief;
            return g.withAlbum ? g.withAlbum(id, receipt) : receipt;
          }
          // The map adapter places the next stop *after* the pickup. Read
          // its real street/deck clue here, independently of the story text.
          const clue = letter.blocked ? '' : letter.clue;
          if (!receipt || nextClue !== clue) {
            nextClue = clue;
            const progress = found + '/3' + (clue ? ' → ' + clue : '');
            brief = clue ? progress : 'Paper Route · ' + progress;
            receipt = 'PAPER ROUTE ' + progress + '\n“' + story.notes[found - 1] + '”';
          }
          return g.fighting ? brief : receipt;
        }
        if (!letter || letter.blocked || g.fighting ||
            !(letter.near ?? distanceSq(letter.p, g.p) <= 13**2)) return '';
        if (g.ride) {
          const exit = g.car ? (g.padActive ? faceLabel(3) + ' EXIT' : 'E EXIT') :
            (g.padActive ? 'HOLD ' + faceLabel(2) : 'E') + ' DISMOUNT';
          return exit + '   ·   WALK TO THE ' + (letter.vane ? 'BLUE PINWHEEL' : 'PINK LETTER');
        }
        if (lastVisit && !lastVisit.blocked && inReach(lastVisit, g.p) && inReach(letter, g.p))
          return 'Paper Route\nStep away, then walk back';
        return letter.approach;
      }
    };
  }
  return {createPaperRoute, finishedStories};
}
