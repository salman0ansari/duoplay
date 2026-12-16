package games

import (
	"duoplay/internal/engine"
	"duoplay/internal/games/archery"
	"duoplay/internal/games/badminton"
	"duoplay/internal/games/blink"
	"duoplay/internal/games/blocks"
	"duoplay/internal/games/bollywood"
	"duoplay/internal/games/bowling"
	"duoplay/internal/games/carrom"
	"duoplay/internal/games/categories"
	"duoplay/internal/games/chain"
	"duoplay/internal/games/charades"
	"duoplay/internal/games/checkers"
	"duoplay/internal/games/chess"
	"duoplay/internal/games/city"
	"duoplay/internal/games/color"
	"duoplay/internal/games/connect"
	"duoplay/internal/games/cricket"
	"duoplay/internal/games/crossword"
	"duoplay/internal/games/dominoes"
	"duoplay/internal/games/dots"
	"duoplay/internal/games/draw"
	"duoplay/internal/games/emoji"
	"duoplay/internal/games/escape"
	"duoplay/internal/games/fleet"
	"duoplay/internal/games/foosball"
	"duoplay/internal/games/football"
	"duoplay/internal/games/golf"
	"duoplay/internal/games/hangman"
	"duoplay/internal/games/hockey"
	"duoplay/internal/games/jigsaw"
	"duoplay/internal/games/know"
	"duoplay/internal/games/ludo"
	"duoplay/internal/games/maze"
	"duoplay/internal/games/memory"
	"duoplay/internal/games/mind"
	"duoplay/internal/games/mines"
	"duoplay/internal/games/mystery"
	"duoplay/internal/games/paper"
	"duoplay/internal/games/penalty"
	"duoplay/internal/games/pingpong"
	"duoplay/internal/games/platform"
	"duoplay/internal/games/pool"
	"duoplay/internal/games/racing"
	"duoplay/internal/games/reversi"
	"duoplay/internal/games/rps"
	"duoplay/internal/games/snake"
	"duoplay/internal/games/snakes"
	"duoplay/internal/games/song"
	"duoplay/internal/games/sudoku"
	"duoplay/internal/games/tower"
	"duoplay/internal/games/truth"
	"duoplay/internal/games/ttt"
	"duoplay/internal/games/typing"
	"duoplay/internal/games/word"
	"duoplay/internal/games/would"
)

type Match = engine.Match
type Command = engine.Command
type Stroke = engine.Stroke
type Secret = engine.Secret

const Tie = engine.Tie
const Rounds = engine.Rounds
const RPSRounds = rps.RPSRounds
const ReversiCells = reversi.ReversiCells

func Has(id string) bool               { return engine.Has(id) }
func IDs() []string                    { return engine.IDs() }
func Start(id string, first int) Match { return engine.Start(id, first) }
func init() {
	engine.Register("platform", platform.Game)
	engine.Register("football", football.Game)
	engine.Register("foosball", foosball.Game)
	engine.Register("pingpong", pingpong.Game)
	engine.Register("paper", paper.Game)
	engine.Register("tower", tower.Game)
	engine.Register("bowling", bowling.Game)
	engine.Register("bollywood", bollywood.Game)
	engine.Register("would", would.Game)
	engine.Register("truth", truth.Game)
	engine.Register("blink", blink.Game)
	engine.Register("hangman", hangman.Game)
	engine.Register("typing", typing.Game)
	engine.Register("word", word.Game)
	engine.Register("maze", maze.Game)
	engine.Register("crossword", crossword.Game)
	engine.Register("sudoku", sudoku.Game)
	engine.Register("dominoes", dominoes.Game)
	engine.Register("checkers", checkers.Game)
	engine.Register("chess", chess.Game)
	engine.Register("archery", archery.Game)
	engine.Register("badminton", badminton.Game)
	engine.Register("blocks", blocks.Game)
	engine.Register("carrom", carrom.Game)
	engine.Register("categories", categories.Game)
	engine.Register("chain", chain.Game)
	engine.Register("charades", charades.Game)
	engine.Register("city", city.Game)
	engine.Register("color", color.Game)
	engine.Register("connect", connect.Game)
	engine.Register("cricket", cricket.Game)
	engine.Register("dots", dots.Game)
	engine.Register("draw", draw.Game)
	engine.Register("emoji", emoji.Game)
	engine.Register("escape", escape.Game)
	engine.Register("fleet", fleet.Game)
	engine.Register("golf", golf.Game)
	engine.Register("hockey", hockey.Game)
	engine.Register("jigsaw", jigsaw.Game)
	engine.Register("know", know.Game)
	engine.Register("ludo", ludo.Game)
	engine.Register("memory", memory.Game)
	engine.Register("mind", mind.Game)
	engine.Register("mines", mines.Game)
	engine.Register("mystery", mystery.Game)
	engine.Register("penalty", penalty.Game)
	engine.Register("pool", pool.Game)
	engine.Register("racing", racing.Game)
	engine.Register("reversi", reversi.Game)
	engine.Register("rps", rps.Game)
	engine.Register("snake", snake.Game)
	engine.Register("snakes", snakes.Game)
	engine.Register("song", song.Game)
	engine.Register("ttt", ttt.Game)
}
