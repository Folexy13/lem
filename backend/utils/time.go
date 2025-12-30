package utils

import (
	"time"

	"github.com/elearning/backend/config"
)

func Now() time.Time {
	return time.Now()
}

func GetAccessTokenExpiry() time.Time {
	cfg := config.Get()
	return time.Now().Add(time.Duration(cfg.JWT.AccessExpiry) * time.Minute)
}

func GetRefreshTokenExpiry() time.Time {
	cfg := config.Get()
	return time.Now().Add(time.Duration(cfg.JWT.RefreshExpiry) * 24 * time.Hour)
}
