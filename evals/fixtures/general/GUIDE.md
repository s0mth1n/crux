# Tallow guide

Tallow is a small command-line tool that turns a folder of Markdown notes into a static site.

## Getting started

Welcome! We're really excited that you've decided to give Tallow a try. In this section, we will walk you through everything you need to know in order to get up and running quickly and easily. It is important to note that Tallow is designed to be simple, so getting started should not take very long at all.

First of all, before you do anything else, you will need to make sure that you have the right version of Node installed on your machine. Tallow requires Node 20 or later in order to work properly. If you are not sure which version you have, you can check by running `node --version` in your terminal.

Once you have confirmed that you have a suitable version of Node, the next step is to install Tallow itself. You can do this by running the following command, which will install it globally so that it is available from anywhere on your system: `npm install -g tallow-notes`.

After the installation has finished, you are now ready to create your very first site. To do this, simply navigate to the folder that contains your notes and run `tallow build`. This command will take all of your Markdown files and turn them into a site, which will be written to a folder called `_site` by default.

If you would like to see what your site looks like before you publish it, you can start a local preview server by running `tallow serve`. By default, the preview server will be available at port 4400, so you can open http://localhost:4400 in your browser to take a look.

Finally, if you want to change any of the default settings, you can do so by creating a file called `tallow.toml` in the root of your notes folder. That's it! You're all set. Happy writing, and we hope you enjoy using Tallow as much as we enjoyed building it!

## Configuration

`tallow.toml` accepts `title`, `base_url` and `output_dir`. Unknown keys are an error.

## Licence

MIT.
