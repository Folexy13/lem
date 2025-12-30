package config

import (
	"fmt"
	"sync"

	"github.com/spf13/viper"
)

type Config struct {
	App      AppConfig      `mapstructure:"app"`
	Database DatabaseConfig `mapstructure:"database"`
	JWT      JWTConfig      `mapstructure:"jwt"`
	Redis    RedisConfig    `mapstructure:"redis"`
}

type AppConfig struct {
	Name        string `mapstructure:"name"`
	Version     string `mapstructure:"version"`
	Environment string `mapstructure:"environment"`
	Port        string `mapstructure:"port"`
	BaseURL     string `mapstructure:"base_url"`
}

type DatabaseConfig struct {
	Host     string `mapstructure:"host"`
	Port     string `mapstructure:"port"`
	User     string `mapstructure:"user"`
	Password string `mapstructure:"password"`
	DBName   string `mapstructure:"db_name"`
	SSLMode  string `mapstructure:"ssl_mode"`
}

type JWTConfig struct {
	AccessSecret  string `mapstructure:"access_secret"`
	RefreshSecret string `mapstructure:"refresh_secret"`
	AccessExpiry  int    `mapstructure:"access_expiry"`  // minutes
	RefreshExpiry int    `mapstructure:"refresh_expiry"` // days
}

type RedisConfig struct {
	Host     string `mapstructure:"host"`
	Port     string `mapstructure:"port"`
	Password string `mapstructure:"password"`
	DB       int    `mapstructure:"db"`
}

var (
	cfg  *Config
	once sync.Once
)

func Init() error {
	var err error
	once.Do(func() {
		viper.SetConfigName(".env")
		viper.SetConfigType("env")
		viper.AddConfigPath(".")
		viper.AutomaticEnv()

		// Bind environment variables
		viper.BindEnv("database.host", "DATABASE_HOST")
		viper.BindEnv("database.port", "DATABASE_PORT")
		viper.BindEnv("database.user", "DATABASE_USER")
		viper.BindEnv("database.password", "DATABASE_PASSWORD")
		viper.BindEnv("database.db_name", "DATABASE_DB_NAME")
		viper.BindEnv("database.ssl_mode", "DATABASE_SSL_MODE")
		
		viper.BindEnv("jwt.access_secret", "JWT_ACCESS_SECRET")
		viper.BindEnv("jwt.refresh_secret", "JWT_REFRESH_SECRET")
		viper.BindEnv("jwt.access_expiry", "JWT_ACCESS_EXPIRY")
		viper.BindEnv("jwt.refresh_expiry", "JWT_REFRESH_EXPIRY")
		
		viper.BindEnv("app.port", "APP_PORT")
		viper.BindEnv("app.environment", "APP_ENVIRONMENT")

		// Set defaults
		viper.SetDefault("app.name", "E-Learning Platform")
		viper.SetDefault("app.version", "1.0.0")
		viper.SetDefault("app.environment", "development")
		viper.SetDefault("app.port", "8080")
		viper.SetDefault("app.base_url", "http://localhost:8080")

		viper.SetDefault("database.host", "localhost")
		viper.SetDefault("database.port", "5432")
		viper.SetDefault("database.ssl_mode", "disable")

		viper.SetDefault("jwt.access_expiry", 15)
		viper.SetDefault("jwt.refresh_expiry", 7)

		viper.SetDefault("redis.host", "localhost")
		viper.SetDefault("redis.port", "6379")
		viper.SetDefault("redis.db", 0)

		if err = viper.ReadInConfig(); err != nil {
			// Config file not found; ignore error if desired
			fmt.Println("Config file not found, using defaults and environment variables")
		}

		cfg = &Config{}
		err = viper.Unmarshal(cfg)
	})
	return err
}

func Get() *Config {
	if cfg == nil {
		panic("Config not initialized")
	}
	return cfg
}

func (d *DatabaseConfig) DSN() string {
	return fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=%s",
		d.Host, d.Port, d.User, d.Password, d.DBName, d.SSLMode)
}
