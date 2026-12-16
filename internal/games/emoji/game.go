package emoji

import (
	"duoplay/internal/engine"
)
import "duoplay/internal/games/quiz"

var Game = engine.Rules{Setup: quiz.Setup, Play: quiz.Play}
